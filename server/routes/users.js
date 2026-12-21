import express from 'express';
import { readData, writeData } from '../utils/storage.js';
import { isValidGmail, GMAIL_ERROR_MESSAGE, formatAddress } from '../utils/validation.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

function sanitizeUser(user) {
  const { passwordHash: _hash, ...safeUser } = user;
  return safeUser;
}

/**
 * PUT /api/users/profile
 * Updates authenticated user's profile details strictly for req.user.id
 */
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const users = await readData('users.json', []);
    const userIndex = users.findIndex((u) => u.id === req.user.id);

    if (userIndex === -1) {
      return res.status(404).json({ message: 'Користувача не знайдено' });
    }

    const current = users[userIndex];
    const {
      name,
      email,
      phone,
      city,
      avatarUrl,
      structuredAddress,
      structuredAddresses,
      addresses,
      specialization,
      experience,
    } = req.body;

    if (email !== undefined) {
      const trimmedEmail = email.trim().toLowerCase();
      if (!isValidGmail(trimmedEmail)) {
        return res.status(400).json({ message: GMAIL_ERROR_MESSAGE });
      }
      const duplicate = users.find(
        (u) => u.id !== req.user.id && u.email.toLowerCase() === trimmedEmail
      );
      if (duplicate) {
        return res.status(409).json({ message: 'Ця електронна пошта вже використовується' });
      }
    }

    let nextStructuredAddresses = current.structuredAddresses || [];
    let nextStructuredAddress = current.structuredAddress || null;
    let nextAddresses = current.addresses || [];
    let nextFormattedAddress = current.formattedAddress || '';
    let nextCity = city !== undefined ? city.trim() : current.city;

    if (current.role === 'client') {
      if (Array.isArray(structuredAddresses)) {
        nextStructuredAddresses = structuredAddresses;
        nextStructuredAddress = structuredAddresses[0] || null;
        nextAddresses = structuredAddresses.map((a) => formatAddress(a)).filter(Boolean);
        nextFormattedAddress = nextAddresses[0] || '';
        if (nextStructuredAddress?.city) {
          nextCity = nextStructuredAddress.city.trim();
        }
      } else if (structuredAddress !== undefined) {
        nextStructuredAddress = structuredAddress;
        nextFormattedAddress = structuredAddress ? formatAddress(structuredAddress) : '';
        if (structuredAddress) {
          nextStructuredAddresses = [
            structuredAddress,
            ...nextStructuredAddresses.slice(1),
          ];
          nextAddresses = nextStructuredAddresses.map((a) => formatAddress(a)).filter(Boolean);
          if (structuredAddress.city) {
            nextCity = structuredAddress.city.trim();
          }
        }
      } else if (Array.isArray(addresses)) {
        nextAddresses = addresses;
        nextFormattedAddress = addresses[0] || '';
      }
    }

    const updated = {
      ...current,
      ...(name !== undefined && { name: name.trim() }),
      ...(email !== undefined && { email: email.trim().toLowerCase() }),
      ...(phone !== undefined && { phone: phone.trim() }),
      city: nextCity,
      ...(avatarUrl !== undefined && { avatarUrl }),
      ...(current.role === 'client'
        ? {
            structuredAddress: nextStructuredAddress,
            structuredAddresses: nextStructuredAddresses,
            formattedAddress: nextFormattedAddress,
            addresses: nextAddresses,
          }
        : {
            ...(specialization !== undefined && { specialization }),
            ...(experience !== undefined && { experience }),
          }),
      updatedAt: new Date().toISOString(),
    };

    users[userIndex] = updated;
    await writeData('users.json', users);

    res.json({
      message: 'Профіль успішно оновлено',
      user: sanitizeUser(updated),
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Помилка оновлення профілю', error: error.message });
  }
});

export default router;
