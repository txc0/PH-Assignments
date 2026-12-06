import type { Request, Response } from 'express';
import { eventService } from './event.service';
import { sendResponse } from '../../utils/sendResponse';

const createEvent = async (req: Request, res: Response) => {
  const event = await eventService.createEvent(req.body, req.user!.id);
  sendResponse(res, 201, 'Event created successfully', event);
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
  const events = await eventService.getAllEvents(search);
  sendResponse(res, 200, 'Events retrieved successfully', events);
};

export const eventController = { createEvent, getAllEvents };