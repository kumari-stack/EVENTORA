const nodemailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});



const sendBookingEmail = async (userEmail, bookingId, eventTitle) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: userEmail,
        subject: `Booking update: ${eventTitle}`,
        text: `Your booking (${bookingId}) for ${eventTitle} has been updated.`
    };
    await transporter.sendMail(mailOptions);
    console.log('Booking email sent successfully',userEmail);
};



const sendOtpEmail = async (email, otp, type) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Your OTP code',
        text: `Your OTP for Eventora is: ${otp}`
    };

    await transporter.sendMail(mailOptions);
    console.log(`OTP email sent to ${email} for ${type}`);
};

module.exports = {sendBookingEmail,sendOtpEmail};
