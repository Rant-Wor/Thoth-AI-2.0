import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export const dynamic = 'force-dynamic';

const MAX_TEXT_LENGTH = 50000;
const TEXT_LIMIT_MESSAGE = '\n\n[Content truncated - exceeded 50,000 character limit]';

/**
 * Extract text from a PDF buffer (lazy load pdf-parse to avoid build issues)
 */
async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(buffer);
    return data.text || '';
  } catch (error) {
    throw new Error(`PDF parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract text from a DOCX buffer
 */
async function extractDocxText(buffer: Buffer): Promise<string> {
  try {
    const mammoth = (await import('mammoth')).default;
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  } catch (error) {
    throw new Error(`DOCX parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract text from plain text formats (TXT, MD, CSV)
 */
function extractPlainText(buffer: Buffer): string {
  return buffer.toString('utf-8');
}

/**
 * Extract text from HTML content using cheerio
 */
function extractHtmlText(html: string): string {
  try {
    const $ = cheerio.load(html);

    // Remove script and style elements
    $('script').remove();
    $('style').remove();

    // Get text content from body or entire document
    const bodyText = $('body').length > 0 ? $('body').text() : $.text();

    // Clean up whitespace
    return bodyText
      .replace(/\s+/g, ' ')
      .trim();
  } catch (error) {
    throw new Error(`HTML parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Truncate text if it exceeds the limit
 */
function truncateText(text: string, limit: number): string {
  if (text.length > limit) {
    return text.substring(0, limit) + TEXT_LIMIT_MESSAGE;
  }
  return text;
}

/**
 * Fetch and extract text from a URL
 */
async function fetchUrlContent(url: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type') || '';
    const content = await response.text();

    // Check if response is HTML
    if (contentType.includes('text/html')) {
      return extractHtmlText(content);
    }

    // Otherwise treat as plain text
    return content;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('URL fetch timeout (exceeded 10 seconds)');
      }
      throw new Error(`Failed to fetch URL: ${error.message}`);
    }
    throw new Error('Failed to fetch URL: Unknown error');
  }
}

/**
 * Parse multipart form data and extract file
 */
async function parseFormData(request: NextRequest): Promise<{ file: File; filename: string }> {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      throw new Error('No file found in request');
    }

    return {
      file,
      filename: file.name,
    };
  } catch (error) {
    throw new Error(`Form data parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract text from uploaded file
 */
async function extractFileText(file: File): Promise<string> {
  const filename = file.name.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  if (filename.endsWith('.pdf')) {
    return extractPdfText(buffer);
  } else if (filename.endsWith('.docx')) {
    return extractDocxText(buffer);
  } else if (filename.endsWith('.txt') || filename.endsWith('.md') || filename.endsWith('.csv')) {
    return extractPlainText(buffer);
  } else {
    throw new Error(`Unsupported file type: ${filename.split('.').pop()}`);
  }
}

/**
 * Handle POST requests for Knowledge Base processing
 */
export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';

    // Mode 1: File Upload (multipart/form-data)
    if (contentType.includes('multipart/form-data')) {
      const { file, filename } = await parseFormData(request);
      const extractedText = await extractFileText(file);
      const truncatedText = truncateText(extractedText, MAX_TEXT_LENGTH);

      return NextResponse.json(
        {
          success: true,
          text: truncatedText,
          filename,
          size: file.size,
        },
        { status: 200 }
      );
    }

    // Mode 2: URL Fetch (JSON body)
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { success: false, error: 'URL is required in request body' },
        { status: 400 }
      );
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid URL format' },
        { status: 400 }
      );
    }

    const extractedText = await fetchUrlContent(url);
    const truncatedText = truncateText(extractedText, MAX_TEXT_LENGTH);

    return NextResponse.json(
      {
        success: true,
        text: truncatedText,
        url,
      },
      { status: 200 }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}
