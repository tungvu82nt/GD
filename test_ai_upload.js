import fs from 'fs';
import path from 'path';

async function testUpload() {
    console.log('1. Đang đăng nhập admin...');
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'admin123456' })
    });
    const loginData = await loginRes.json();
    const token = loginData.data?.token;

    if (!token) {
        console.error('Đăng nhập thất bại:', loginData);
        return;
    }
    console.log('Đăng nhập thành công! Đang tiến hành upload hình ảnh...');

    const imagePath = 'd:\\Tool\\WEB\\LOVABLE\\GD\\docs\\photo_2026-02-28_23-44-16.jpg';

    const imageBuffer = fs.readFileSync(imagePath);
    const blob = new Blob([imageBuffer], { type: 'image/jpeg' });
    const formData = new FormData();
    formData.append('image', blob, 'photo_2026-02-28_23-44-16.jpg');

    console.log('2. Đang phân tích hình ảnh (sẽ tốn vài giây đến chục giây)...');
    const uploadRes = await fetch('http://localhost:5000/api/ai-orders/analyze', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
        },
        body: formData
    });

    const uploadData = await uploadRes.json();
    console.log('\n======================================================');
    console.log('KẾT QUẢ TRÍCH XUẤT ĐƠN HÀNG (BULK UPLOAD):');
    console.log('======================================================\n');
    if (uploadData.data && uploadData.data.extracted_data) {
        const orders = uploadData.data.extracted_data;
        console.log(`Đã phát hiện và bóc tách được: ${orders.length} đơn hàng!\n`);
        orders.forEach((o, i) => {
            console.log(`[Đơn #${i + 1}] Khách: ${o.customer_name} | SĐT: ${o.customer_phone} | Tiền: ${o.amount}`);
            console.log(`   Địa chỉ: ${o.address}`);
            console.log(`   Loại hàng - Ghi chú: ${o.order_type} | ${o.notes || 'Không có'}`);
            console.log('------------------------------------------------------');
        });

        console.log('\n3. Đang gọi API tạo bulk orders...');
        const createRes = await fetch('http://localhost:5000/api/ai-orders/create-bulk-orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                orders: orders,
                image_url: uploadData.data.image?.url,
                image_analysis: uploadData.data.ai_analysis?.analysis
            })
        });
        const createData = await createRes.json();
        console.log('Kết quả tạo bulk:', createData);

    } else {
        console.log('Lỗi phân tích:', JSON.stringify(uploadData, null, 2));
    }
}

testUpload().catch(console.error);
