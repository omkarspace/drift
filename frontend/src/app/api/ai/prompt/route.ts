import { NextResponse } from 'next/server'

type HistoryItem = { role: string; text: string }

export async function POST(req: Request) {
  const body = await req.json()
  const prompt: string = (body?.prompt ?? '')
  const history: HistoryItem[] = (body?.history ?? []) as HistoryItem[]

  // Simple heuristic-based mock reply
  const lower = prompt.toLowerCase()
  let reply = "I’m Drift AI assistant. Here to help with AI observability."
  if (lower.includes('drift')) {
    reply = 'Drift detection helps you identify distribution changes in data and model outputs.'
  } else if (lower.includes('insight') || lower.includes('insights')) {
    reply = 'Here is an AI-generated insight based on your current metrics.'
  } else if (lower.includes('action') || lower.includes('suggest')) {
    reply = 'Recommended action: review alerts and consider adjusting thresholds for drift.'
  }

  return NextResponse.json({ reply })
}
