import express from 'express';
import { readData, writeData } from '../utils/storage.js';
import { formatAddress } from '../utils/validation.js';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/bookings
 * Protected: returns bookings scoped by user role
 * - client: strictly bookings where booking.userId === req.user.id
 * - master: incoming client bookings (optionally filtered by ?scope=specialty)
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const bookings = await readData('bookings.json', []);

    if (req.user.role === 'master') {
      const { scope } = req.query;

      if (scope === 'specialty') {
        const users = await readData('users.json', []);
        const masterUser = users.find((u) => u.id === req.user.id);
        const masterSpecialty = masterUser?.specialization;

        if (!masterSpecialty) {
          return res.json([]);
        }

        const matched = bookings.filter((b) => {
          const bookingCategory = b.category || b.specialty || b.data?.category;
          return bookingCategory === masterSpecialty;
        });
        return res.json(matched);
      }

      return res.json(bookings);
    }

    // Client strictly sees ONLY their own bookings
    const clientBookings = bookings.filter((b) => b.userId === req.user.id);
    return res.json(clientBookings);
  } catch (error) {
    console.error('Fetch bookings error:', error);
    res.status(500).json({ message: 'Помилка отримання списку заявок', error: error.message });
  }
});

/**
 * POST /api/bookings
 * Creates a new master booking request bound to req.user.id if authenticated
 */
router.post('/', optionalAuthMiddleware, async (req, res) => {
  try {
    const {
      phone,
      clientName,
      serviceId,
      serviceName,
      category,
      date,
      timeSlot,
      address,
      structuredAddress,
      description,
      contactMethod,
    } = req.body;

    const cleanPhone = (phone || '').replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 9) {
      return res.status(400).json({ message: 'Введіть коректний номер телефону (від 9 цифр)' });
    }

    const formattedAddr = structuredAddress
      ? formatAddress(structuredAddress)
      : address?.trim() || 'Узгоджується з диспетчером';

    const bookingCategory = category || 'repair';
    const bookings = await readData('bookings.json', []);

    const newBooking = {
      id: `bk_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      userId: req.user?.id || null,
      masterId: null,
      masterName: null,
      category: bookingCategory,
      specialty: bookingCategory,
      status: 'pending',
      createdAt: new Date().toISOString(),
      data: {
        clientName: clientName?.trim() || req.user?.name || 'Клієнт',
        phone: phone.trim(),
        serviceId: serviceId || null,
        serviceName: serviceName || 'Послуга майстра',
        category: bookingCategory,
        date: date || new Date().toISOString().split('T')[0],
        timeSlot: timeSlot || 'Терміново (до 45 хв)',
        address: formattedAddr,
        structuredAddress: structuredAddress || null,
        description: description?.trim() || 'Виклик майстра з сайту',
        contactMethod: contactMethod || 'phone',
      },
      message: 'Заявку успішно прийнято диспетчером',
    };

    bookings.unshift(newBooking);
    await writeData('bookings.json', bookings);

    res.status(201).json(newBooking);
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ message: 'Помилка створення заявки', error: error.message });
  }
});

/**
 * PATCH /api/bookings/:id/accept
 * Master accepts a pending booking
 */
router.patch('/:id/accept', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'master') {
      return res.status(403).json({ message: 'Тільки майстер може приймати заявки в роботу' });
    }

    const bookings = await readData('bookings.json', []);
    const index = bookings.findIndex((b) => b.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ message: 'Заявку не знайдено' });
    }

    const users = await readData('users.json', []);
    const masterUser = users.find((u) => u.id === req.user.id);

    const booking = bookings[index];
    if (booking.status !== 'pending' && booking.masterId && booking.masterId !== req.user.id) {
      return res.status(409).json({ message: 'Цю заявку вже прийняв інший майстер' });
    }

    const updatedBooking = {
      ...booking,
      status: 'in_progress',
      masterId: req.user.id,
      masterName: masterUser?.name || 'Майстер',
      acceptedAt: new Date().toISOString(),
    };

    bookings[index] = updatedBooking;
    await writeData('bookings.json', bookings);

    res.json({
      message: 'Заявку успішно прийнято в роботу',
      booking: updatedBooking,
    });
  } catch (error) {
    console.error('Accept booking error:', error);
    res.status(500).json({ message: 'Помилка прийняття заявки', error: error.message });
  }
});

export default router;
