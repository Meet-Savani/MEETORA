const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const User = require('../models/User.model');
const { uploadToCloudinary } = require('../utils/cloudinary');
const { authenticate } = require('../middleware/auth');

const JWT_EXPIRES_IN = '30d';
const COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const setAuthCookie = (res, token) => {
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('meetora_token', token, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        maxAge: COOKIE_MAX_AGE_MS,
        path: '/',
    });
};

// USER REGISTER 
router.post("/register", async (req, res) => {
    try {
        const { firstName, lastName, email, password, profileImage } = req.body;

        const cleanEmail = (email || '').trim().toLowerCase();
        const cleanFirstName = (firstName || '').trim();
        const cleanLastName = (lastName || '').trim();

        if (!cleanEmail || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const escapedEmail = cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const existingUser = await User.findOne({
            email: { $regex: new RegExp(`^${escapedEmail}$`, 'i') }
        });
        if (existingUser) {
            return res.status(400).json({ message: "An account with this email already exists" });
        }

        let profileImagePath = "";
        if (profileImage && typeof profileImage === 'string' && profileImage.trim().length > 0) {
            profileImagePath = await uploadToCloudinary(profileImage, 'dream_home/users');
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            firstName: cleanFirstName,
            lastName: cleanLastName,
            email: cleanEmail, 
            password: hashedPassword,
            profileImagePath,
            role: "user"
        });

        await newUser.save();

        const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET_KEY, {
            expiresIn: JWT_EXPIRES_IN,
        });
        setAuthCookie(res, token);
        const userObj = newUser.toObject();
        delete userObj.password;

        res.status(201).json({ message: "User registered successfully", user: userObj, token });
    } catch (error) {
        return res.status(500).json({ message: error.message || "Internal Server error", error: error.message });
    }
});

// USER LOGIN 
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const cleanEmail = (email || '').trim().toLowerCase();

        if (!cleanEmail || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }
        
        // Find user by email case-insensitively to prevent spurious failures from casing or whitespace
        const escapedEmail = cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const user = await User.findOne({
            email: { $regex: new RegExp(`^${escapedEmail}$`, 'i') }
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        let isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, {
            expiresIn: JWT_EXPIRES_IN,
        });
        setAuthCookie(res, token);
        const userObj = user.toObject();
        delete userObj.password;

        res.status(200).json({ user: userObj, token, message: "User logged in successfully" });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
});

// SESSION RESTORE
router.get("/me", authenticate, async (req, res) => {
    try {
        return res.status(200).json({ user: req.user });
    } catch (error) {
        return res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
});

// USER LOGOUT
router.post("/logout", (req, res) => {
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie('meetora_token', {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        path: '/',
    });
    return res.status(200).json({ message: "Logged out successfully" });
});

module.exports = router; 
