import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { readData, writeData } from '../utils/storage.js';
import { isValidGmail, GMAIL_ERROR_MESSAGE, formatAddress } from '../utils/validation.js';
import { authMiddleware, JWT_SECRET } from '../middleware/auth.js';

const router = express.Router();

function sanitizeUser(user) {
  const { passwordHash: _hash, ...safeUser } = user;
  return safeUser;
}

/**
 * POST /api/auth/register
 */
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      role,
      city,
      specialization,
      experience,
      structuredAddress,
      structuredAddresses,
      addresses,
      avatarUrl,
    } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ message: "Ім'я повинно містити щонайменше 2 символи" });
    }

    const trimmedEmail = (email || '').trim().toLowerCase();
    if (!isValidGmail(trimmedEmail)) {
      return res.status(400).json({ message: GMAIL_ERROR_MESSAGE });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Пароль повинен містити не менше 6 символів' });
    }

    const userRole = role === 'master' ? 'master' : 'client';
    if (userRole === 'master' && !specialization) {
      return res.status(400).json({ message: 'Оберіть вашу спеціальність / профіль робіт' });
    }

    const users = await readData('users.json', []);

    const existingUser = users.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (existingUser) {
      return res.status(409).json({ message: 'Користувач із такою електронною поштою вже існує' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    let userStructuredAddresses = [];
    let userAddresses = [];
    let primaryStructured = null;
    let formattedAddress = '';

    if (userRole === 'client') {
      if (Array.isArray(structuredAddresses) && structuredAddresses.length > 0) {
        userStructuredAddresses = structuredAddresses;
        primaryStructured = structuredAddresses[0];
        userAddresses = structuredAddresses.map((a) => formatAddress(a)).filter(Boolean);
        formattedAddress = userAddresses[0] || '';
      } else if (structuredAddress && (structuredAddress.street || structuredAddress.city)) {
        primaryStructured = structuredAddress;
        userStructuredAddresses = [structuredAddress];
        formattedAddress = formatAddress(structuredAddress);
        userAddresses = formattedAddress ? [formattedAddress] : [];
      } else if (Array.isArray(addresses) && addresses.length > 0) {
        userAddresses = addresses;
        formattedAddress = addresses[0];
      }
    }

    const resolvedCity =
      primaryStructured?.city?.trim() || city?.trim() || 'Ужгород';

    const newUser = {
      id: userId,
      name: name.trim(),
      email: trimmedEmail,
      phone: phone?.trim() || '',
      passwordHash,
      role: userRole,
      city: resolvedCity,
      specialization: userRole === 'master' ? specialization : null,
      experience: userRole === 'master' ? experience || '1-3' : null,
      structuredAddress: userRole === 'client' ? primaryStructured : null,
      structuredAddresses: userRole === 'client' ? userStructuredAddresses : [],
      formattedAddress: userRole === 'client' ? formattedAddress : '',
      addresses: userRole === 'client' ? userAddresses : [],
      avatarUrl: avatarUrl || null,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    await writeData('users.json', users);

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Реєстрація успішна',
      user: sanitizeUser(newUser),
      token,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Помилка реєстрації на сервері', error: error.message });
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', async (req, res) => {
  try {
    const rawEmail = (req.body.email || req.body.emailOrPhone || '').trim().toLowerCase();
    const { password } = req.body;

    if (!isValidGmail(rawEmail)) {
      return res.status(400).json({ message: GMAIL_ERROR_MESSAGE });
    }

    if (!password) {
      return res.status(400).json({ message: 'Введіть пароль' });
    }

    const users = await readData('users.json', []);
    const user = users.find((u) => u.email.toLowerCase() === rawEmail);

    if (!user) {
      return res.status(401).json({ message: 'Користувача з такою поштою не знайдено' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Невірний пароль' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Успішний вхід',
      user: sanitizeUser(user),
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Помилка авторизації на сервері', error: error.message });
  }
});

/**
 * GET /api/auth/me
 * Protected endpoint returning current user profile
 */
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const users = await readData('users.json', []);
    const user = users.find((u) => u.id === req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'Профіль користувача не знайдено' });
    }

    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(500).json({ message: 'Помилка перевірки сесії', error: error.message });
  }
});

export default router;
