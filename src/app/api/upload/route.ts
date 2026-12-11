import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { requireActionActor } from '@/lib/auth-helpers';
import { AuthorizationError } from '@/lib/permissions';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireActionActor();

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json(
        {
          error:
            'File storage token (BLOB_READ_WRITE_TOKEN) is not configured in this environment. Paste a direct link instead.',
        },
        { status: 503 },
      );
    }

    const body = (await request.json()) as HandleUploadBody;

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        return {
          allowedContentTypes: ['image/png', 'image/jpeg', 'application/pdf'],
          maximumSizeInBytes: 4 * 1024 * 1024,
          tokenPayload: JSON.stringify({ userId: actor.id, role: actor.role }),
        };
      },
      onUploadCompleted: async () => {
        // Upload tracking is stored when the client attaches the resulting URL to a Deliverable, Message, or PaymentClaim.
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
