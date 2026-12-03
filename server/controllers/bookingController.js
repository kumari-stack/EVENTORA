const crypto=require('crypto');
const Booking=require('../models/Bookings');
const OTP=require('../models/OTP');
const Event=require('../models/Event');
const{sendOtpEmail,sendBookingEmail}=require('../utils/email');

const generateOTP=()=>{
    return crypto.randomInt(100000,1000000).toString();
};

exports.sendBookingOTP=async(req,res)=>{
    try{
        const otp=generateOTP();
        await OTP.findOneAndDelete({email:req.user.email,action:'event_booking'});
        await OTP.create({email:req.user.email,otp,action:'event_booking'});
        await sendOtpEmail(req.user.email,otp,'event_booking');
        res.json({message:'OTP sent to your email'});
    }catch(error){
        res.status(500).json({error:error.message});
    }
};

exports.bookEvent=async(req,res)=>{
    try{
        const{eventId,otp}=req.body;
        if(!eventId||!otp){
            return res.status(400).json({error:'Event ID and OTP are required'});
        }

        const otpRecord=await OTP.findOne({email:req.user.email,otp,action:'event_booking'});
        if(!otpRecord){
            return res.status(400).json({message:'Invalid OTP'});
        }

        const event=await Event.findById(eventId);
        if(!event){
            return res.status(404).json({error:'Event not found'});
        }

        const existingBooking=await Booking.findOne({
            userID:req.user._id,
            eventID:eventId,
            status:{$ne:'cancelled'}
        });
        if(existingBooking){
            return res.status(400).json({error:'You have already booked this event'});
        }

        const reservedEvent=await Event.findOneAndUpdate(
            {_id:eventId,availableSeats:{$gt:0}},
            {$inc:{availableSeats:-1}},
            {new:true}
        );
        if(!reservedEvent){
            return res.status(400).json({error:'No seats available for this event'});
        }

        let booking;
        try{
            booking=await Booking.create({
                userID:req.user._id,
                eventID:eventId,
                status:'pending',
                paymentStatus:'non_paid',
                amount:reservedEvent.ticketPrice
            });
        }catch(error){
            await Event.findByIdAndUpdate(eventId,{$inc:{availableSeats:1}});
            throw error;
        }

        await OTP.deleteMany({email:req.user.email,action:'event_booking'});
        let emailWarning;
        try{
            await sendBookingEmail(req.user.email,booking._id,reservedEvent.title);
        }catch(error){
            console.error('Booking created, but confirmation email failed:',error);
            emailWarning='Booking created, but confirmation email could not be sent';
        }

        res.status(201).json({
            message:emailWarning||'Booking created. Please check your email',
            booking
        });
    }catch(error){
        res.status(500).json({error:error.message});
    }
};

exports.getMyBookings=async(req,res)=>{
    try{
        const bookings=await Booking.find({userID:req.user._id}).populate('eventID');
        res.json(bookings);
    }catch(error){
        res.status(500).json({error:error.message});
    }
};

exports.confirmBooking=async(req,res)=>{
    try{
        const{paymentStatus}=req.body;
        if(!['paid','non_paid'].includes(paymentStatus)){
            return res.status(400).json({error:'Invalid payment status'});
        }

        const booking=await Booking.findById(req.params.id)
            .populate('eventID')
            .populate('userID');
        if(!booking){
            return res.status(404).json({error:'Booking not found'});
        }
        if(booking.status==='cancelled'){
            return res.status(400).json({error:'Cannot confirm a cancelled booking'});
        }

        booking.status='confirmed';
        booking.paymentStatus=paymentStatus;
        await booking.save();

        let emailWarning;
        try{
            await sendBookingEmail(booking.userID.email,booking._id,booking.eventID.title);
        }catch(error){
            console.error('Booking confirmed, but confirmation email failed:',error);
            emailWarning='Booking confirmed, but confirmation email could not be sent';
        }

        res.json({
            message:emailWarning||'Booking confirmed',
            booking
        });
    }catch(error){
        res.status(500).json({error:error.message});
    }
};

exports.cancelBooking=async(req,res)=>{
    try{
        const existingBooking=await Booking.findById(req.params.id);
        if(!existingBooking){
            return res.status(404).json({error:'Booking not found'});
        }
        if(existingBooking.userID.toString()!==req.user._id.toString()&&req.user.role!=='admin'){
            return res.status(403).json({error:'Not authorized to cancel this booking'});
        }

        const booking=await Booking.findOneAndUpdate(
            {_id:req.params.id,status:{$ne:'cancelled'}},
            {$set:{status:'cancelled'}},
            {new:true}
        );
        if(!booking){
            return res.status(400).json({error:'Booking is already cancelled'});
        }

        await Event.findByIdAndUpdate(booking.eventID,{$inc:{availableSeats:1}});
        res.json({message:'Booking cancelled successfully',booking});
    }catch(error){
        res.status(500).json({error:error.message});
    }
};
