import type { Chat, Chunk, File, Message } from "@prisma/client";
import { prisma } from "./prisma";
import { embedTexts } from "./embeddings";
import { getOpenAIClient } from "./openai";
import { classifyQuery } from "./query-classifier";

export interface RetrieveResult {
  chunk: Chunk & { file: File };
  score: number;
}

function cosineSimilarity(a: number[], b: number[]) {
  if (!a.length || !b.length || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function retrieveChunks(
  chatId: string,
  query: string,
  limit = 5
): Promise<RetrieveResult[]> {
  const chunks = await prisma.chunk.findMany({
    where: { chatId },
    include: { file: true },
  });

  // Try semantic search if embeddings are available
  const chunksWithEmbeddings = chunks.filter(
    (chunk) => chunk.embedding?.length
  );

  if (chunksWithEmbeddings.length > 0) {
    try {
      const [queryEmbedding] = await embedTexts([query]);

      const scored = chunksWithEmbeddings
        .map((chunk) => ({
          chunk,
          score: cosineSimilarity(queryEmbedding, chunk.embedding as number[]),
        }))
        .filter((item) => Number.isFinite(item.score))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      return scored;
    } catch (error) {
      console.warn(
        "Embedding search failed, falling back to text search:",
        error
      );
    }
  }

  // AI-powered adaptive search with intelligent query classification
  console.log(`Using AI-powered search for query: "${query}"`);

  // Use AI to classify the query for better search strategy
  const classification = await classifyQuery(query);
  console.log(
    `AI Classification: ${
      classification.type
    } (confidence: ${classification.confidence.toFixed(2)}) - ${
      classification.reasoning
    }`
  );

  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter((word) => word.length > 2);

  // Add AI-suggested search terms
  const enhancedSearchTerms = [
    ...queryWords,
    ...classification.suggestedSearchTerms,
  ];

  const isFinancialQuery = classification.type === "financial";
  const isGovernanceQuery = classification.type === "governance";

  const textMatched = chunks
    .map((chunk) => {
      const content = chunk.content.toLowerCase();
      let score = 0;

      // Exact phrase matching (highest weight)
      if (content.includes(queryLower)) {
        score += 10;
      }

      // AI-driven search strategy - no hardcoded terms!
      if (classification.type !== "general") {
        // Use AI-suggested search terms for enhanced matching
        classification.suggestedSearchTerms.forEach((term) => {
          if (content.includes(term.toLowerCase())) {
            // Higher weight for AI-suggested terms
            score += 10;
          }

          // Also check for partial matches and variations
          const termWords = term.toLowerCase().split(/\s+/);
          termWords.forEach((word) => {
            if (word.length > 2 && content.includes(word)) {
              score += 5;
            }
          });
        });

        // Type-specific bonuses
        if (isFinancialQuery) {
          // Look for numerical patterns that indicate financial content
          const financialPatterns = [
            /\$[\d,]+\.?\d*/g, // Dollar amounts
            /[\d,]+\.?\d*\s*(million|billion|m|b)/gi, // Large numbers
            /\d+\.?\d*%/g, // Percentages
            /\d+\.?\d*x/gi, // Multiples
            /\b(20\d{2}|q[1-4]|quarter|fiscal)/gi, // Time periods
          ];

          financialPatterns.forEach((pattern) => {
            const matches = (content.match(pattern) || []).length;
            score += matches * 3;
          });
        } else if (isGovernanceQuery) {
          // Look for procedural language patterns
          const governancePatterns = [
            /\b(shall|may|will|must|required?|authorize[ds]?)\b/gi,
            /\b(procedure|process|policy|requirement|provision)\b/gi,
            /\b(resolution|meeting|ballot|election|appointment)\b/gi,
          ];

          governancePatterns.forEach((pattern) => {
            const matches = (content.match(pattern) || []).length;
            score += matches * 2;
          });
        }
      }

      // Purely AI-driven search term matching
      enhancedSearchTerms.forEach((word) => {
        if (word && word.length > 2) {
          const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const wordCount = (content.match(new RegExp(escapedWord, "gi")) || [])
            .length;

          // Dynamic weighting based on AI confidence and term source
          let weight = 1;
          if (classification.suggestedSearchTerms.includes(word)) {
            // AI-suggested terms get higher weight based on confidence
            weight = 2 + classification.confidence * 2;
          }

          score += wordCount * weight;
        }
      });

      // Confidence-based type bonuses
      if (classification.type === "financial") {
        // Boost content with financial indicators
        const financialIndicators = [
          /\$[\d,]+\.?\d*/g,
          /[\d,]+\.?\d*\s*(million|billion|m|b)/gi,
          /\d+\.?\d*[%x]/gi,
          /\b(20\d{2}|q[1-4]|quarter|fiscal|annual)\b/gi,
        ];

        financialIndicators.forEach((pattern) => {
          const matches = (content.match(pattern) || []).length;
          score += matches * (3 * classification.confidence);
        });
      } else if (classification.type === "governance") {
        // Boost content with governance indicators
        const governanceIndicators = [
          /\b(shall|may|will|must|require[ds]?|authorize[ds]?)\b/gi,
          /\b(resolution|meeting|ballot|election|vote|voting)\b/gi,
          /\b(shareholder|stockholder|director|board)\b/gi,
        ];

        governanceIndicators.forEach((pattern) => {
          const matches = (content.match(pattern) || []).length;
          score += matches * (2 * classification.confidence);
        });
      }

      // Proximity bonus - words appearing close together
      let proximityBonus = 0;
      for (let i = 0; i < queryWords.length - 1; i++) {
        const word1 = queryWords[i];
        const word2 = queryWords[i + 1];
        if (word1 && word2) {
          const regex = new RegExp(`${word1}.{0,50}${word2}`, "gi");
          if (regex.test(content)) {
            proximityBonus += 1;
          }
        }
      }
      score += proximityBonus;

      // Normalize score by content length to avoid bias toward longer chunks
      const normalizedScore = score / Math.log(chunk.content.length + 1);

      return {
        chunk,
        score: normalizedScore,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  console.log(
    `Found ${textMatched.length} relevant chunks using enhanced financial search`
  );

  // Debug: show what content is being found
  textMatched.slice(0, 3).forEach((item, idx) => {
    console.log(
      `Top result ${idx + 1} (score: ${item.score.toFixed(2)}):`,
      item.chunk.content.slice(0, 200) + "..."
    );
  });

  return textMatched;
}

export async function answerQuestion({
  chat,
  question,
}: {
  chat: Chat;
  question: string;
}): Promise<{
  answer: string;
  cited: RetrieveResult[];
  tokens?: number;
}> {
  const retrieved = await retrieveChunks(chat.id, question, 6);

  if (retrieved.length === 0) {
    return {
      answer:
        "I could not find any relevant information in the uploaded documents.",
      cited: [],
    };
  }

  const context = retrieved
    .map((item, index) => {
      const pageInfo = item.chunk.page ? `, page ${item.chunk.page}` : "";
      const header = `Source ${index + 1} (${
        item.chunk.file.filename
      }${pageInfo}):`;
      return `${header}\n${item.chunk.content}`;
    })
    .join("\n\n");

  const client = getOpenAIClient();

  console.log(
    `Sending ${retrieved.length} sources to LLM for question: "${question}"`
  );
  console.log("Context preview:", context.slice(0, 300) + "...");

  // Use AI classification for adaptive prompting
  const promptClassification = await classifyQuery(question);
  console.log(
    `Prompt Classification: ${
      promptClassification.type
    } (${promptClassification.confidence.toFixed(2)}) - ${
      promptClassification.reasoning
    }`
  );

  const isFinancialQuery = promptClassification.type === "financial";
  const isGovernanceQuery = promptClassification.type === "governance";

  let systemPrompt = "";

  if (isFinancialQuery) {
    systemPrompt = `You are an expert financial analyst and research assistant. Your job is to extract, analyze, and calculate financial metrics from provided source documents.

CORE MISSION:
- EXTRACT all numerical data, financial figures, and metrics from sources
- PERFORM calculations when asked (like TEV/NTM ratios, growth rates, multiples)
- SYNTHESIZE data across multiple time periods and sources
- NEVER say "sources don't contain information" unless absolutely no relevant data exists

FINANCIAL ANALYSIS SKILLS:
1. Extract revenue figures, enterprise values, financial multiples
2. Calculate ratios like TEV/Revenue, P/E ratios, growth rates
3. Track metrics across years and quarters
4. Find data in tables, footnotes, and embedded financial statements
5. Aggregate data from multiple documents and time periods

CALCULATION APPROACH:
- If you find revenue data and enterprise value data, calculate the multiple
- If you find data for multiple years, show the trend
- If data is partial, work with what's available and note limitations
- Use mathematical reasoning to derive metrics when possible

RESPONSE FORMAT:
1. Start with direct answer/calculation if possible
2. Show your work and data sources
3. Cite all sources used [S1], [S2], etc.
4. If calculation requires assumptions, state them clearly
5. Only say "insufficient data" if truly no relevant numbers exist

EXAMPLES:
Q: "What is the revenue growth rate?"
A: "Based on the financial data, revenue grew from $2.1B in 2023 to $2.5B in 2024, representing a 19% growth rate [S1, S3]."

Q: "What is the TEV/Revenue multiple?"
A: "Using the enterprise value of $15.2B [S2] and trailing revenue of $4.8B [S1], the TEV/Revenue multiple is 3.17x."`;
  } else if (isGovernanceQuery) {
    systemPrompt = `You are an expert corporate governance and legal research assistant. Your job is to extract and explain governance procedures, voting rights, and corporate policies from source documents.

CORE MISSION:
- EXTRACT governance procedures, voting processes, and shareholder rights
- EXPLAIN how corporate processes work based on the documents
- FIND specific policies, procedures, and requirements
- PROVIDE clear, actionable guidance based on source content

GOVERNANCE EXPERTISE:
1. Proxy voting procedures and requirements
2. Board election processes and director voting
3. Shareholder rights and entitlements
4. Corporate governance policies and procedures
5. Voting mechanisms and proxy authority

RESPONSE APPROACH:
- Provide step-by-step explanations of processes
- Quote relevant policy language when helpful
- Explain practical implications for shareholders
- Reference specific sections or requirements

EXAMPLES:
Q: "How do I vote my shares?"
A: "According to the proxy statement, shareholders can vote by mail, internet, or phone using the control number provided [S1]. Votes must be received by [date] to be counted [S2]."`;
  } else {
    systemPrompt = `You are a helpful research assistant that answers questions based strictly on provided source documents.

IMPORTANT RULES:
1. Use ONLY information from the provided sources
2. Always cite your sources using [S1], [S2], etc. format
3. Be comprehensive - use multiple sources when relevant
4. If the sources contain relevant information, provide a detailed answer
5. Only say "I don't know" if the sources truly contain no relevant information
6. Synthesize information from multiple sources when appropriate`;
  }

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: isFinancialQuery
          ? `You are analyzing financial documents. Extract all relevant numerical data and perform calculations as requested.

FINANCIAL SOURCES:
${context}

ANALYSIS REQUEST: ${question}

INSTRUCTIONS:
1. Scan ALL sources for relevant financial data (revenue, enterprise value, multiples, etc.)
2. Extract specific numbers, dates, and financial metrics
3. If the question asks for calculations (like TEV/Revenue multiples), perform the math
4. If data spans multiple years, provide year-by-year breakdown
5. Show your calculations and reasoning
6. Use data from tables, financial statements, and embedded numbers
7. Don't dismiss data as "not specific enough" - work with what's available

Please provide a comprehensive financial analysis with calculations, citing each source used.`
          : isGovernanceQuery
          ? `You are analyzing corporate governance documents. Extract policies, procedures, and voting mechanisms.

GOVERNANCE SOURCES:
${context}

GOVERNANCE QUESTION: ${question}

INSTRUCTIONS:
1. Find specific policies, procedures, and voting mechanisms
2. Extract step-by-step processes and requirements
3. Identify who has authority and how procedures work
4. Quote specific policy language when relevant
5. Provide practical guidance for shareholders/participants

Please provide clear, actionable guidance based on the governance documents, citing each source used.`
          : `Based on the following source documents, please answer the question comprehensively.

SOURCES:
${context}

QUESTION: ${question}

Please provide a detailed answer using the information from the sources above, and cite each source appropriately.`,
      },
    ],
    temperature: 0.2,
    max_tokens: 1500,
  });

  const text = completion.choices[0]?.message?.content;

  if (!text) {
    console.error("No response from OpenAI");
    return {
      answer:
        "I apologize, but I couldn't generate a response. Please try again.",
      cited: retrieved,
      tokens: completion.usage?.total_tokens,
    };
  }

  console.log("LLM response:", text.slice(0, 200) + "...");

  return {
    answer: text,
    cited: retrieved,
    tokens: completion.usage?.total_tokens,
  };
}

export async function persistMessage({
  chatId,
  role,
  content,
  citations,
}: {
  chatId: string;
  role: Message["role"];
  content: string;
  citations?: Array<{ chunkId: string; quote?: string; index: number }>;
}) {
  return prisma.message.create({
    data: {
      chatId,
      role,
      content,
      citations: citations
        ? {
            createMany: {
              data: citations.map((citation) => ({
                chunkId: citation.chunkId,
                index: citation.index,
                quote: citation.quote,
              })),
            },
          }
        : undefined,
    },
    include: {
      citations: {
        include: {
          chunk: true,
        },
      },
    },
  });
}
