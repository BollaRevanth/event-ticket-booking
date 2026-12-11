const backendOrigin = process.env.BACKEND_ORIGIN;
const rewrites = [
  { source: '/:page(login|register|events|bookings|admin)', destination: '/index.html' },
];

if (backendOrigin) {
  rewrites.unshift({
    source: '/api/:path*',
    destination: new URL(backendOrigin).origin + '/api/:path*',
  });
}

export const config = { framework: 'vite', rewrites };
