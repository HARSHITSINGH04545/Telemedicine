// // import nodemailer from "nodemailer";

// // const sendEmail = async (to, subject, text) => {
// //   try {
// //     const transporter = nodemailer.createTransport({
// //       service: "gmail",
// //       auth: {
// //         user: process.env.EMAIL_USER,
// //         pass: process.env.EMAIL_PASS,
// //       },
// //     });

// //     await transporter.sendMail({
// //       from: process.env.EMAIL_USER,
// //       to,
// //       subject,
// //       text,
// //     });

// //     console.log("✅ Email sent");
// //   } catch (error) {
// //     console.log("❌ Email error:", error.message);
// //   }
// // };

// // export default sendEmail;
// import nodemailer from "nodemailer";

// const sendEmail = async (to, subject, userName, date, time, doctorName) => {
//   try {
//     const transporter = nodemailer.createTransport({
//       service: "gmail",
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//       },
//     });

//     const htmlContent = `
//       <div style="font-family: Arial, sans-serif; background-color: #eff6ff; padding: 20px;">
//         <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.1);">
          
//           <!-- Header -->
//           <div style="background: #2563eb; color: white; padding: 20px; text-align: center;">
//             <h2>Appointment Confirmed ✅</h2>
//           </div>

//           <!-- Body -->
//           <div style="padding: 20px; color: #1e3a8a;">
//             <p>Hi <strong>${userName}</strong>,</p>
//             <p>Your appointment has been successfully booked. Here are the details:</p>

//             <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin: 15px 0;">
//               <p><strong>👨‍⚕️ Doctor:</strong> ${doctorName}</p>
//               <p><strong>📅 Date:</strong> ${date}</p>
//               <p><strong>⏰ Time:</strong> ${time}</p>
//             </div>

//             <p>Please make sure to arrive 10 minutes early.</p>
//             <p>If you need to reschedule, contact us anytime.</p>

//             <p style="margin-top: 20px;">Stay healthy,<br/><strong>TeleMedicine Team</strong></p>
//           </div>

//           <!-- Footer -->
//           <div style="background: #e0e7ff; text-align: center; padding: 15px; font-size: 12px; color: #1e40af;">
//             © ${new Date().getFullYear()} TeleMedicine. All rights reserved.
//           </div>

//         </div>
//       </div>
//     `;

//     await transporter.sendMail({
//       from: `"TeleMedicine" <${process.env.EMAIL_USER}>`,
//       to,
//       subject,
//       html:  htmlContent,
//     });

//     console.log("✅ Email sent successfully");
//   } catch (error) {
//     console.log("❌ Email error:", error.message);
//   }
// };

// export default sendEmail;

import nodemailer from "nodemailer";

const sendEmail = async (to, subject, html) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"MediBook App" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html, // ✅ HTML instead of text
    });

    console.log("✅ Email sent");
  } catch (error) {
    console.log("❌ Email error:", error.message);
  }
};

export default sendEmail;