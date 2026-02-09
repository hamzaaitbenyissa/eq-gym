"""
AI feedback generation service.
Handles generating structured, scenario-driven feedback reports using Gemini API.
Dynamically selects 4-6 EQ dimensions based on scenario category and tags.
"""
import json
from typing import List, Dict, Optional
from services.gemini_client import get_feedback_client
from config import FEEDBACK_MODEL

# EQ Dimension Pool with descriptions
EQ_DIMENSIONS = {
    "self_awareness": {
        "name": "Self-Awareness",
        "description": "Recognizing your own emotions, triggers, and how they affect your behavior"
    },
    "self_regulation": {
        "name": "Self-Regulation",
        "description": "Controlling impulsive feelings and behaviors, managing emotions in healthy ways"
    },
    "motivation": {
        "name": "Motivation",
        "description": "Being driven to achieve, remaining optimistic despite setbacks"
    },
    "empathy": {
        "name": "Empathy",
        "description": "Understanding others' emotions, needs, and concerns"
    },
    "social_skills": {
        "name": "Social Skills",
        "description": "Managing relationships, navigating social situations effectively"
    },
    "assertiveness": {
        "name": "Assertiveness",
        "description": "Expressing needs and boundaries clearly without being aggressive"
    },
    "communication_clarity": {
        "name": "Communication Clarity",
        "description": "Expressing ideas clearly, concisely, and persuasively"
    },
    "active_listening": {
        "name": "Active Listening",
        "description": "Fully focusing on what others say, understanding their message"
    },
    "conflict_resolution": {
        "name": "Conflict Resolution",
        "description": "Addressing disagreements constructively, finding solutions"
    },
    "boundary_setting": {
        "name": "Boundary Setting",
        "description": "Establishing and maintaining healthy limits in relationships"
    },
    "persuasion": {
        "name": "Persuasion",
        "description": "Influencing others ethically through compelling arguments"
    },
    "composure": {
        "name": "Composure",
        "description": "Staying calm and collected under pressure or provocation"
    }
}

# Category to EQ dimension mapping
CATEGORY_EQ_MAP = {
    "workplace": ["assertiveness", "communication_clarity", "self_regulation", "composure", "persuasion", "conflict_resolution"],
    "customer_service": ["empathy", "composure", "active_listening", "conflict_resolution", "self_regulation", "communication_clarity"],
    "relationships": ["empathy", "communication_clarity", "boundary_setting", "active_listening", "self_awareness", "social_skills"],
    "roommates": ["assertiveness", "boundary_setting", "conflict_resolution", "communication_clarity", "empathy", "composure"],
    "public_speaking": ["composure", "communication_clarity", "self_regulation", "social_skills", "persuasion", "self_awareness"],
    "negotiations": ["assertiveness", "persuasion", "composure", "communication_clarity", "active_listening", "self_regulation"],
    "healthcare": ["empathy", "composure", "active_listening", "self_awareness", "communication_clarity", "self_regulation"],
}

def select_eq_dimensions(category: str, tags: List[str] = None) -> List[str]:
    """
    Select 4-6 relevant EQ dimensions based on scenario category and tags.
    """
    # Get base dimensions from category
    base_dims = CATEGORY_EQ_MAP.get(category, ["empathy", "assertiveness", "communication_clarity", "self_regulation", "composure"])
    
    # Map common tags to EQ dimensions
    tag_eq_map = {
        "Assertiveness": "assertiveness",
        "Empathy": "empathy",
        "Composure": "composure",
        "Boundaries": "boundary_setting",
        "Conflict Resolution": "conflict_resolution",
        "Persuasion": "persuasion",
        "Negotiation": "persuasion",
        "De-escalation": "conflict_resolution",
        "Listening": "active_listening",
        "Self-Advocacy": "assertiveness",
        "Professionalism": "self_regulation",
        "Leadership": "social_skills",
        "Vulnerability": "self_awareness",
        "Confidence": "composure",
        "Quick Thinking": "self_regulation",
        "Patience": "self_regulation",
        "Firmness": "assertiveness",
        "Clarity": "communication_clarity",
    }
    
    # Add dimensions from tags
    selected = list(base_dims[:4])  # Start with top 4 from category
    
    if tags:
        for tag in tags:
            if tag in tag_eq_map:
                dim = tag_eq_map[tag]
                if dim not in selected and len(selected) < 6:
                    selected.append(dim)
    
    # Ensure we have at least 4, at most 6
    while len(selected) < 4 and len(base_dims) > len(selected):
        for dim in base_dims:
            if dim not in selected and len(selected) < 4:
                selected.append(dim)
                break
    
    return selected[:6]


def build_feedback_prompt(
    transcript: List[Dict[str, str]], 
    scenario_title: str,
    scenario_description: str,
    selected_dimensions: List[str]
) -> str:
    """
    Build a structured prompt that forces deep, component-level feedback.
    """
    # Build dimension descriptions for the prompt
    dim_descriptions = []
    for dim_id in selected_dimensions:
        dim = EQ_DIMENSIONS.get(dim_id, {"name": dim_id.replace("_", " ").title(), "description": ""})
        dim_descriptions.append(f"- {dim['name']}: {dim['description']}")
    
    prompt = f"""You are an expert EQ (Emotional Intelligence) coach analyzing a practice conversation.

SCENARIO: "{scenario_title}"
CONTEXT: {scenario_description}

CONVERSATION TRANSCRIPT:
{json.dumps(transcript, indent=2)}

YOUR TASK:
Provide deep, actionable coaching feedback for EACH of the following EQ dimensions.
This must feel like expert coaching, not a vague summary.

EQ DIMENSIONS TO EVALUATE:
{chr(10).join(dim_descriptions)}

=== STRICT OUTPUT REQUIREMENTS ===

For EACH EQ dimension above, you MUST provide:

1. **score** (1-5 integer): How well did the user demonstrate this skill?
   - 1 = Poor, significant issues
   - 2 = Below average, needs work
   - 3 = Average, some good moments
   - 4 = Good, minor improvements possible
   - 5 = Excellent, expert level

2. **why_it_matters** (1-2 sentences): Why is this EQ dimension critical in THIS specific scenario? Be specific to the context.

3. **strengths** (array of 2-3 strings): What did the user do WELL for this dimension? Be specific, cite moments from the conversation.

4. **weaknesses** (array of 2-3 strings): Where did the user FALL SHORT? Be specific and constructive.

5. **improvement_tips** (array of 3 strings): Concrete, actionable advice. NOT vague platitudes. 
   Examples of BAD tips: "Be more empathetic", "Try to listen better"
   Examples of GOOD tips: "Pause 2-3 seconds before responding to emotional statements", "Acknowledge the other person's feelings before presenting your counterpoint"

6. **improved_examples** (array of 3 objects): Each object has:
   - "original": An actual or representative suboptimal statement from the user
   - "better": A significantly improved version showing how to say it better
   - "focus": What aspect this example demonstrates (e.g., "tone softening", "assertive clarity", "empathetic acknowledgment")
   
   Each example MUST demonstrate a DIFFERENT improvement angle.

=== JSON OUTPUT FORMAT ===

Return ONLY valid JSON matching this exact structure:

{{
  "eq_components": [
    {{
      "id": "dimension_id",
      "name": "Dimension Name",
      "score": 4,
      "why_it_matters": "In this scenario...",
      "strengths": ["Specific strength 1", "Specific strength 2"],
      "weaknesses": ["Specific weakness 1", "Specific weakness 2"],
      "improvement_tips": ["Tip 1", "Tip 2", "Tip 3"],
      "improved_examples": [
        {{"original": "...", "better": "...", "focus": "focus area 1"}},
        {{"original": "...", "better": "...", "focus": "focus area 2"}},
        {{"original": "...", "better": "...", "focus": "focus area 3"}}
      ]
    }}
  ]
}}

=== QUALITY GUARDRAILS ===

- DO NOT collapse everything into one summary
- DO NOT give only 1 tip or 1 example per dimension
- DO NOT use generic advice that could apply to any conversation
- DO reference specific moments from the transcript
- DO make each improved_example demonstrate a different skill angle
- EVERY dimension MUST have the complete structure above

Respond ONLY with the JSON. No markdown, no explanations, no code blocks.
"""
    return prompt


async def generate_feedback(
    transcript: List[Dict[str, str]], 
    scenario_title: str,
    scenario_data: Dict = None
) -> Optional[dict]:
    """
    Generate structured, deep feedback using Gemini based on session transcript.
    
    Args:
        transcript: List of transcript messages with 'role' and 'content'
        scenario_title: Title of the scenario that was practiced
        scenario_data: Full scenario data including category, tags, description
        
    Returns:
        Feedback report dictionary with eq_components array
        Returns None if generation fails or transcript is empty
    """
    if not transcript:
        return None

    # Extract scenario metadata
    category = scenario_data.get("category", "workplace") if scenario_data else "workplace"
    tags = scenario_data.get("tags", []) if scenario_data else []
    description = scenario_data.get("description", scenario_title) if scenario_data else scenario_title
    
    # Select relevant EQ dimensions
    selected_dimensions = select_eq_dimensions(category, tags)
    
    # Build the structured prompt
    prompt = build_feedback_prompt(transcript, scenario_title, description, selected_dimensions)
    
    try:
        client = get_feedback_client()
        response = await client.aio.models.generate_content(
            model=FEEDBACK_MODEL,
            contents=prompt,
            config={
                "response_mime_type": "application/json",
                "temperature": 0.7,
            }
        )
        
        # Extract text
        feedback_text = response.text
        result = json.loads(feedback_text)
        
        # Add transcript to result
        result["transcript"] = transcript
        
        return result
    except json.JSONDecodeError as e:
        print(f"Failed to parse feedback JSON: {e}")
        print(f"Response text: {response.text if 'response' in locals() else 'No response'}")
        return None
    except Exception as e:
        print(f"Feedback generation error: {e}")
        return None
