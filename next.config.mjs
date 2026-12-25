/** @type {import('next').NextConfig} */
// output: 'export' يطلع موقع ثابت في فولدر out ترفعه على أي استضافة
const nextConfig = { output: 'export', images: { unoptimized: true } };
export default nextConfig;
