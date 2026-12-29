import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { amount, projectId, teamType } = await req.json();

    if (!amount || !projectId || !teamType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: 'Payments are not configured yet.' },
        { status: 503 }
      );
    }

    // Initialize Razorpay only when this endpoint is called, not during build.
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    // Razorpay receipt max length is 40 chars, so use last 8 chars of projectId + timestamp.
    const shortId = projectId.slice(-8);
    const timestamp = Date.now().toString().slice(-8);
    const receipt = `${shortId}_${timestamp}`;

    const options = {
      amount: amount * 100,
      currency: 'INR',
      receipt,
      notes: {
        projectId,
        teamType,
        userId,
      },
    };

    const order = await razorpay.orders.create(options);

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    console.error('Razorpay order creation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create payment order' },
      { status: 500 }
    );
  }
}
