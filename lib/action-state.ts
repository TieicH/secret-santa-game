export type ActionState = { error?: string };

export type SpinResult = { name?: string; error?: string };

export type Pair = { giver: string; receiver: string };

export type Thread = Pair & { messages: { id: string; body: string; fromGiver: boolean }[] };
