import { getOpenAIClient } from "./openai";

export type QueryType = "financial" | "governance" | "general";

export interface QueryClassification {
  type: QueryType;
  confidence: number;
  reasoning: string;
  suggestedSearchTerms: string[];
}

/**
 * AI-powered query classification using OpenAI
 * Much more accurate than regex patterns
 */
export async function classifyQuery(
  query: string
): Promise<QueryClassification> {
  try {
    const client = getOpenAIClient();

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are an expert query analysis AI for financial and corporate document search. Your job is to classify queries and suggest the BEST search terms to find relevant content.

CATEGORIES:
1. "financial" - Financial metrics, calculations, performance, money-related
2. "governance" - Corporate procedures, voting, policies, compliance  
3. "general" - Operations, strategy, business model, other topics

CRITICAL TASK: Suggest search terms that will find the EXACT content needed to answer the query.

For financial queries, suggest:
- Specific financial line items mentioned
- Related accounting terms
- Numerical patterns to look for
- Time periods (quarters, years)
- Alternative terminology

For governance queries, suggest:
- Procedural keywords
- Legal terminology
- Policy names
- Voting mechanisms
- Stakeholder types

RESPONSE FORMAT (JSON only):
{
  "type": "financial|governance|general",
  "confidence": 0.0-1.0,
  "reasoning": "Why this classification and strategy",
  "suggestedSearchTerms": ["specific_term1", "related_term2", "alternative_term3", "numerical_pattern4", "time_period5"]
}

EXAMPLES:
Query: "What is the cost of gross contract reimbursables in 2025?"
Response: {
  "type": "financial",
  "confidence": 0.95,
  "reasoning": "Asking for specific cost line item with year",
  "suggestedSearchTerms": ["gross contract reimbursables", "contract reimbursables", "reimbursable costs", "cost of services", "2025", "costs", "expenses", "service costs"]
}

Query: "How are shares voted if I give a proxy?"
Response: {
  "type": "governance", 
  "confidence": 0.93,
  "reasoning": "Asking about proxy voting procedures",
  "suggestedSearchTerms": ["proxy voting", "voting instructions", "proxy procedures", "shareholder voting", "voting process", "proxy statement", "voting rights"]
}`,
        },
        {
          role: "user",
          content: `Classify this query: "${query}"`,
        },
      ],
      temperature: 0.1,
      max_tokens: 200,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error("No classification response");
    }

    try {
      const classification = JSON.parse(response);

      // Validate the response
      if (
        !classification.type ||
        !["financial", "governance", "general"].includes(classification.type)
      ) {
        throw new Error("Invalid classification type");
      }

      return {
        type: classification.type,
        confidence: classification.confidence ?? 0.8,
        reasoning: classification.reasoning ?? "AI classification",
        suggestedSearchTerms: classification.suggestedSearchTerms ?? [],
      };
    } catch (parseError) {
      console.warn("Failed to parse classification response:", parseError);
      // Fallback to regex-based classification
      return fallbackClassification(query);
    }
  } catch (error) {
    console.warn("AI classification failed, using fallback:", error);
    return fallbackClassification(query);
  }
}

/**
 * Fallback classification using improved regex patterns
 */
function fallbackClassification(query: string): QueryClassification {
  const queryLower = query.toLowerCase();

  // Enhanced financial detection
  const financialScore = countMatches(queryLower, [
    /\b(revenue|sales|income|profit|earnings|ebitda)\b/g,
    /\b(cost|costs|expense|expenses|reimbursable|reimbursables)\b/g,
    /\b(ratio|multiple|valuation|growth|margin|rate)\b/g,
    /\b(financial|quarter|quarterly|annual|yearly)\b/g,
    /\b(tev|ntm|pe|ev|roi|irr)\b/g,
    /\$[\d,]+|[\d,]+\.?\d*\s*(million|billion|m|b)/g,
    /\d+\.?\d*x|\d+%/g,
  ]);

  // Enhanced governance detection
  const governanceScore = countMatches(queryLower, [
    /\b(proxy|proxies|voting|vote|voted|ballot)\b/g,
    /\b(board|director|directors|shareholder|shareholders)\b/g,
    /\b(governance|election|meeting|resolution)\b/g,
    /\b(policy|procedure|requirement|authority|right)\b/g,
  ]);

  // Determine type based on scores
  let type: QueryType = "general";
  let confidence = 0.6;

  if (financialScore > governanceScore && financialScore > 0) {
    type = "financial";
    confidence = Math.min(0.9, 0.6 + financialScore * 0.1);
  } else if (governanceScore > 0) {
    type = "governance";
    confidence = Math.min(0.9, 0.6 + governanceScore * 0.1);
  }

  return {
    type,
    confidence,
    reasoning: `Fallback classification: financial=${financialScore}, governance=${governanceScore}`,
    suggestedSearchTerms: extractKeyTerms(queryLower),
  };
}

function countMatches(text: string, patterns: RegExp[]): number {
  return patterns.reduce((total, pattern) => {
    const matches = text.match(pattern);
    return total + (matches ? matches.length : 0);
  }, 0);
}

function extractKeyTerms(query: string): string[] {
  return query
    .split(/\s+/)
    .filter((word) => word.length > 3)
    .slice(0, 5);
}
