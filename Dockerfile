# Minimal Frontend - Just serve static HTML
FROM nginx:alpine

# Copy a simple index file
COPY public/index.html /usr/share/nginx/html/index.html

# Copy nginx config
RUN echo 'server { listen 3000; root /usr/share/nginx/html; index index.html; location / { try_files $uri $uri/ /index.html; } }' > /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
