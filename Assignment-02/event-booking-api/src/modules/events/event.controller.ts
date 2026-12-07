import type { Request, Response } from 'express';
import { eventService } from './event.service';
import { sendResponse } from '../../utils/sendResponse';
import { parseId } from '../../utils/parseId';

const createEvent = async (req: Request, res: Response) => {
  const event = await eventService.createEvent(req.body, req.user!.id);
  sendResponse(res, 201, 'Event created successfully', event);
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
  const events = await eventService.getAllEvents(search);
  sendResponse(res, 200, 'Events retrieved successfully', events);
};

const getEventById = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const event = await eventService.getEventById(id);
  sendResponse(res, 200, 'Event retrieved successfully', event);
};

const updateEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const event = await eventService.updateEvent(id, req.user!.id, req.body);
  sendResponse(res, 200, 'Event updated successfully', event);
};

const deleteEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  await eventService.deleteEvent(id, req.user!.id);
  sendResponse(res, 200, 'Event deleted successfully', null);
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};