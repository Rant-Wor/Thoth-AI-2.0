import { NextRequest, NextResponse } from 'next/server';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
  systemPrompt: string;
  model: string;
  apiKey: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();

    // Validate required fields
    if (!body.apiKey) {
      return NextResponse.json(
        { error: 'Missing API key' },
        { status: 400 }
      );
    }

    if (!body.model) {
      return NextResponse.json(
        { error: 'Missing model' },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.messages)) {
      return NextResponse.json(
        { error: 'Invalid messages format' },
        { status: 400 }
      );
    }

    if (!body.systemPrompt) {
      return NextResponse.json(
        { error: 'Missing systemPrompt' },
        { status: 400 }
      );
    }

    // Construct messages array: system prompt first, then user messages
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: body.systemPrompt,
      },
      ...body.messages,
    ];

    // Call OpenAI Chat Completions API
    const openaiResponse = await fetch(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${body.apiKey}`,
        },
        body: JSON.stringify({
          model: body.model,
          messages,
          stream: true,
          temperature: 0.7,
        }),
      }
    );

    // Handle OpenAI API errors
    if (!openaiResponse.ok) {
      const errorData = await openaiResponse.json().catch(() => ({}));
      console.error('OpenAI API error:', errorData);

      return NextResponse.json(
        {
          error: 'OpenAI API error',
          details: errorData,
          status: openaiResponse.status,
        },
        { status: openaiResponse.status }
      );
    }

    // Forward the streaming response
    const openaiStream = openaiResponse.body;

    if (!openaiStream) {
      return NextResponse.json(
        { error: 'No response body from OpenAI' },
        { status: 500 }
      );
    }

    // Create a readable stream that transforms the OpenAI stream
    const transformStream = new TransformStream({
      transform(chunk, controller) {
        controller.enqueue(chunk);
      },
    });

    openaiStream.pipeTo(transformStream.writable);

    // Return streaming response with proper headers
    return new NextResponse(transformStream.readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    return NextResponse.json(
      { error: 'Internal server error', details: errorMessage },
      { status: 500 }
    );
  }
}
