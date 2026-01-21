require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const connectDB = require('./config/db');

const createAdmin = async () => {
    await connectDB();

    const email = 'admin@example.com';
    const password = 'admin123';

    try {
        let user = await User.findOne({ email });
        if (user) {
            console.log('Admin user already exists');
            user.role = 'admin'; // Ensure role is admin
            await user.save();
            console.log('Updated existing user to admin');
        } else {
            const salt = await bcrypt.genSalt(10);
            const hash = await bcrypt.hash(password, salt);
            user = new User({
                name: 'System Admin',
                email,
                password: hash,
                role: 'admin',
                department: 'IT',
                institution: 'University'
            });
            await user.save();
            console.log('Admin user created successfully');
        }
    } catch (err) {
        console.error('Error creating admin:', err);
    } finally {
        mongoose.connection.close();
    }
};

createAdmin();
