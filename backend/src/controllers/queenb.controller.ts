import type { QueenbChatResponse } from '@beesafe/shared';
import type { RequestHandler } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { unitViewerOf } from '../middleware/session.ts';
import { queenbChatBody } from '../schemas/requests.ts';
import type { QueenbChatService } from '../services/queenb-chat.service.ts';

export class QueenbController {
  readonly #chat: QueenbChatService;

  constructor(chat: QueenbChatService) {
    this.#chat = chat;
  }

  /** POST /api/queenb/chat → 200 { reply }. Students and teachers alike */
  chat: RequestHandler = async (req, res) => {
    this.#chat.checkEnabled();
    const { body } = parseRequest(req, { body: queenbChatBody });
    res.json({ reply: await this.#chat.reply(unitViewerOf(res), body) } satisfies QueenbChatResponse);
  };
}
