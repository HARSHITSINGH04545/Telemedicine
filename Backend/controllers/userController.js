import express from "express";
import validator from "validator";
import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import razorpay from "razorpay";
import sendEmail from "./sendEmail.js";
import crypto from "crypto";
// API for register user

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.json({ success: false, message: "Missing Detail" });
    }

    //validating email format
    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "Enter a valid email" });
    }

    //validating strong password
    if (password.length < 8) {
      return res.json({ success: false, message: "Enter a strong password" });
    }

    //check user existed
    const existedUser = await userModel.findOne({ email });

    if (existedUser) {
      return res.status(409).json({
        success: false,
        message: "User with email already exists",
      });
    }

    //hashing the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userData = {
      name,
      email,
      password: hashedPassword,
    };

    const newUser = new userModel(userData);

    const user = await newUser.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    res.json({ success: true, token });
  } catch (error) {
    console.log("error:", error);

    return res.json({ success: false, message: error.message });
  }
};

//api for user login

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email });

    //check user exist
    if (!user) {
      return res.json({ success: false, message: "User does not exist" });
    }

    //check for password
    const isMatch = await bcrypt.compare(password, user.password);

    if (isMatch) {
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
      return res.json({ success: true, token });
    } else {
      return res.json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};

//API to get user profile data

const getProfile = async (req, res) => {
  try {
    const { userId } = req.body;

    const userData = await userModel.findById(userId).select("-password");

    res.json({ success: true, userData });
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};

//API to update user profile

const updateProfile = async (req, res) => {
  try {
    const { userId, name, phone, address, dob, gender } = req.body;

    const imageFile = req.file;

    if (!name || !phone || !dob || !gender) {
      return res.json({ success: false, message: "Data missing" });
    }

    await userModel.findByIdAndUpdate(userId, {
      name,
      phone,
      address: JSON.parse(address),
      dob,
      gender,
    });

    if (imageFile) {
      // upload image to cloudinary
      const imageUpload = await cloudinary.uploader.upload(imageFile.path, {
        resource_type: "image",
      });

      const imageURL = imageUpload.secure_url;

      await userModel.findByIdAndUpdate(userId, { image: imageURL });
    }

    res.json({ success: true, message: "Profile Updated" });
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};

//API to book appointment

const bookAppointment = async (req, res) => {
  try {
    const { userId, docId, slotDate, slotTime } = req.body;
    const docData = await doctorModel.findById(docId).select("-password");

    if (!docData.available) {
      return res.json({ success: false, message: "Doctor is not availble " });
    }

    let slots_booked = docData.slots_booked;

    //checking for slot availablity
    if (slots_booked[slotDate]) {
      if (slots_booked[slotDate].includes(slotTime)) {
        return res.json({
          success: false,
          message: "Slot not availble ",
        });
      } else {
        slots_booked[slotDate].push(slotTime);
      }
    } else {
      slots_booked[slotDate] = [];
      slots_booked[slotDate].push(slotTime);
    }

    const userData = await userModel.findById(userId).select("-password");

    delete docData.slots_booked;

    const appointmentData = {
      userId,
      docId,
      userData,
      docData,
      amount: docData.fees,
      slotTime,
      slotDate,
      date: Date.now(),
    };

    const newAppointment = new appointmentModel(appointmentData);
    await newAppointment.save();

    //save new slots data in docdata

    await doctorModel.findByIdAndUpdate(docId, { slots_booked });

    res.json({ success: true, message: "Appointment Booked" });
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};

//API to get user appointments for backend my-appointments page

const listAppointment = async (req, res) => {
  try {
    const { userId } = req.body;
    const appointments = await appointmentModel.find({ userId });

    if (!appointments) {
      return res.json({ success: false, message: "No Appointment" });
    }

    res.json({ success: true, appointments });
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};

// API to cancel appointment
// const cancelAppointment = async (req, res) => {
//   try {
//     const { userId, appointmentId } = req.body;
//     const appointmentData = await appointmentModel.findById(appointmentId);

//     if (appointmentData.userId !== userId) {
//       return res.json({ success: false, message: "Unauthorized action" });
//     }

//     await appointmentModel.findByIdAndUpdate(appointmentId, {
//       cancelled: true,
//     });

//     // releaseing doctor slot
//     const { docId, slotDate, slotTime } = appointmentData;

//     const doctorData = await doctorModel.findById(docId);

//     let slots_booked = doctorData.slots_booked;
//     slots_booked[slotDate] = slots_booked[slotDate].filter(
//       (e) => e !== slotTime
//     );

//     await doctorModel.findByIdAndUpdate(docId, { slots_booked });

//     res.json({ success: true, message: "Appointment Cancelled" });
//   } catch (error) {
//     console.log("error:", error);
//     res.json({ success: false, message: error.message });
//   }
// };


const cancelAppointment = async (req, res) => {
  try {
    const { userId, appointmentId } = req.body;
    const appointmentData = await appointmentModel.findById(appointmentId);

    if (appointmentData.userId !== userId) {
      return res.json({ success: false, message: "Unauthorized action" });
    }

    await appointmentModel.findByIdAndUpdate(appointmentId, {
      cancelled: true,
    });

    // releasing doctor slot
    const { docId, slotDate, slotTime } = appointmentData;

    const doctorData = await doctorModel.findById(docId);

    let slots_booked = doctorData.slots_booked;
    slots_booked[slotDate] = slots_booked[slotDate].filter(
      (e) => e !== slotTime
    );

    await doctorModel.findByIdAndUpdate(docId, { slots_booked });

    // 🔥 ADD THIS EMAIL PART
    await sendEmail(
      appointmentData.userData.email,
      "Appointment Cancelled ❌",
      `
      <div style="font-family: Arial; padding: 20px; background:#f4f4f4;">
        <div style="max-width:600px;margin:auto;background:white;padding:20px;border-radius:10px;">
          
          <h2 style="color:red;text-align:center;">Appointment Cancelled ❌</h2>
          
          <p>Hello <b>${appointmentData.userData.name}</b>,</p>
          
          <p>Your appointment has been successfully cancelled.</p>

          <hr/>

          <p><b>Doctor:</b> ${appointmentData.docData.name}</p>
          <p><b>Date:</b> ${appointmentData.slotDate}</p>
          <p><b>Time:</b> ${appointmentData.slotTime}</p>

          <p style="color:red;"><b>Status:</b> Cancelled</p>

          ${
            appointmentData.payment
              ? `<p style="color:orange;"><b>Refund:</b> Will be processed soon 💰</p>`
              : ""
          }

          <hr/>

          <p style="text-align:center;">
            You can book another appointment anytime.
          </p>

        </div>
      </div>
      `
    );

    res.json({ success: true, message: "Appointment Cancelled" });
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};
// API for make payment of appointment using razorpay
const razorpayInstance = new razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const paymentRazorpay = async (req, res) => {
  try {
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);

    if (!appointmentData) {
      return res.json({
        success: false,
        message: "Appointment cancelled or not found",
      });
    }

    // creating options for razorpay payment

    const options = {
      amount: appointmentData.amount * 100,
      currency: process.env.CURRENCY,
      receipt: appointmentId,
    };

    //creating of an order
    const order = await razorpayInstance.orders.create(options);

    res.json({ success: true, order });
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};

// API to verify payment
// const verifyRazorpay = async (req, res) => {
//   try {
//     const { razorpay_order_id } = req.body;
//     const orderInfo = await razorpayInstance.orders.fetch(razorpay_order_id);

//     if (orderInfo.status === "paid") {
//       await appointmentModel.findByIdAndUpdate(orderInfo.receipt, {
//         payment: true,
//       });

//       res.json({ success: true, message: "Payment successfull" });
//     } else {
//       res.json({ success: false, message: "Payment failed" });
//     }
//   } catch (error) {
//     console.log("error:", error);
//     res.json({ success: false, message: error.message });
//   }
// };
//new  varifyrazorpay fuction which can also handle email...
// const verifyRazorpay = async (req, res) => {
//   try {
//     const {
//       razorpay_order_id,
//       razorpay_payment_id,
//       razorpay_signature,
//       appointmentId,
//     } = req.body;

//     const body = razorpay_order_id + "|" + razorpay_payment_id;

//     const expectedSignature = crypto
//       .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
//       .update(body)
//       .digest("hex");

//     if (expectedSignature === razorpay_signature) {
      
//       // ✅ Update DB
//       const appointment = await appointmentModel.findByIdAndUpdate(
//         appointmentId,
//         { payment: true },
//         { new: true }
//       );

//       // ✅ SEND EMAIL
//       await sendEmail(
//       //   appointment.userData.email,
//       //   "Appointment Confirmed",
//       //   `Your appointment is confirmed.\n\nDoctor: ${appointment.docData.name}\nDate: ${appointment.slotDate}\nTime: ${appointment.slotTime}\n\nPayment: Successful`
//       // 
//   //      appointment.userData.email,
//   // "Appointment Confirmed",
//   // appointment.userData.name,
//   // appointment.slotDate,
//   // appointment.slotTime,
//   // appointment.docData.name

//     appointment.userData.email,
//   "Appointment Confirmed ✅",
//   `
//   <div style="font-family: Arial; padding: 20px; background-color: #f4f4f4;">
//     <div style="max-width: 600px; margin: auto; background: white; padding: 20px; border-radius: 10px;">
      
//       <h2 style="color: #4CAF50; text-align: center;">Appointment Confirmed 🎉</h2>
      
//       <p>Hello <b>${appointment.userData.name}</b>,</p>
      
//       <p>Your appointment has been successfully booked.</p>

//       <hr/>

//       <p><b>Doctor:</b> ${appointment.docData.name}</p>
//       <p><b>Date:</b> ${appointment.slotDate}</p>
//       <p><b>Time:</b> ${appointment.slotTime}</p>
//       <p><b>Amount Paid:</b> ₹${appointment.amount}</p>

//       <p style="color: green;"><b>Payment Status:</b> Paid ✅</p>

//       <hr/>

//       <p style="text-align: center;">
//         Thank you for using our service ❤️
//       </p>

//     </div>
//   </div>
//   `
//       );

//       return res.json({ success: true });
//     }

//     res.json({ success: false });

//   } catch (error) {
//     console.log("error:", error);
//     res.json({ success: false, message: error.message });
//   }
// };

// import sendEmail from "../utils/sendEmail.js";

const verifyRazorpay = async (req, res) => {
  try {
    const { razorpay_order_id } = req.body;

    const orderInfo = await razorpayInstance.orders.fetch(
      razorpay_order_id
    );

    if (orderInfo.status === "paid") {
      // 🔥 STEP 1: GET appointment data
      const appointment = await appointmentModel.findById(
        orderInfo.receipt
      );

      // 🔥 STEP 2: UPDATE DB
      await appointmentModel.findByIdAndUpdate(orderInfo.receipt, {
        payment: true,
      });

      // 🔥 STEP 3: SEND EMAIL
      await sendEmail(
        appointment.userData.email,
        "Appointment Confirmed ✅",
        `
        <div style="font-family: Arial; padding: 20px;">
          <h2 style="color: green;">Payment Successful 🎉</h2>
          <p>Hello <b>${appointment.userData.name}</b>,</p>
          <p>Your appointment is confirmed.</p>

          <p><b>Doctor:</b> ${appointment.docData.name}</p>
          <p><b>Date:</b> ${appointment.slotDate}</p>
          <p><b>Time:</b> ${appointment.slotTime}</p>
          <p><b>Amount:</b> ₹${appointment.amount}</p>

          <p style="color: green;"><b>Status:</b> Paid ✅</p>
        </div>
        `
      );

      res.json({ success: true, message: "Payment successful" });
    } else {
      res.json({ success: false, message: "Payment failed" });
    }
  } catch (error) {
    console.log("error:", error);
    res.json({ success: false, message: error.message });
  }
};

export {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  bookAppointment,
  listAppointment,
  cancelAppointment,
  paymentRazorpay,
  verifyRazorpay,
};
