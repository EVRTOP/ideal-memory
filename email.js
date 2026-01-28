require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'QQ',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendAlertEmail = async (toEmail, contactName, lastCheckIn) => {
    if (!toEmail || toEmail.includes('example.com')) {
        console.log('Skipping email send (invalid/default email):', toEmail);
        return false;
    }

    const date = new Date(lastCheckIn).toLocaleString('zh-CN');

    const mailOptions = {
        from: '"Pulse Life Check" <no-reply@pulse.app>',
        to: toEmail,
        subject: `【紧急】来自 ${contactName} 的 Pulse 安全预警`,
        text: `
        ${contactName}，您好。
        
        这是 Pulse 生命签到系统自动发送的紧急预警。
        用户在设定的时间内没有进行签到。
        
        上次签到时间: ${date}
        
        请立即尝试联系用户确认安全。
        `,
        html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
            <h2 style="color: #ff3333;">⚠️ 紧急预警触发</h2>
            <p><strong>${contactName}</strong>，您好。</p>
            <p>这是 Pulse 生命签到系统自动发送的紧急预警。用户在设定的时间内没有进行签到。</p>
            <hr>
            <p><strong>上次签到时间:</strong> ${date}</p>
            <hr>
            <p style="color: #555;">请立即尝试联系用户确认其安全状况。</p>
        </div>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent: %s', info.messageId);
        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        return false;
    }
};


const sendTestEmail = async (toEmail) => {
    const mailOptions = {
        from: '"Pulse System" <no-reply@pulse.app>',
        to: toEmail,
        subject: '【测试】Pulse 邮件服务配置成功',
        text: '如果您收到这封邮件，说明您的 Pulse 预警系统邮件服务已配置正确。',
        html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #4CAF50; border-radius: 8px;">
            <h2 style="color: #4CAF50;">✅ 邮件服务配置成功</h2>
            <p>如果您收到这封邮件，说明您的 Pulse 预警系统邮件服务已配置正确。</p>
            <p>请放心使用。</p>
        </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Test Email Error:', error);
        return false;
    }
};

module.exports = { sendAlertEmail, sendTestEmail };
