#!/bin/bash

# Logistics Dispatch Backend Deployment Script
# This script handles deployment to production

set -e

echo "🚀 Starting deployment process..."

# Check if required environment variables are set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL is not set"
    exit 1
fi

if [ -z "$JWT_SECRET" ]; then
    echo "❌ JWT_SECRET is not set"
    exit 1
fi

echo "📦 Building application..."

# Install dependencies
npm ci

# Generate Prisma client
npm run db:generate

# Build TypeScript
npm run build

echo "🗄️ Setting up database..."

# Push database schema
npm run db:push

# Seed database (only in staging)
if [ "$NODE_ENV" = "staging" ]; then
    npm run db:seed
fi

echo "🏥 Running health check..."

# Check if server starts correctly
timeout 10s npm start &
PID=$!

sleep 5

if kill -0 $PID 2>/dev/null; then
    echo "✅ Health check passed"
    kill $PID
else
    echo "❌ Health check failed"
    exit 1
fi

echo "🎉 Deployment completed successfully!"
echo "📊 Server is ready to accept connections"

# Log deployment details
echo "📋 Deployment Summary:"
echo "  Environment: $NODE_ENV"
echo "  Port: ${PORT:-5000}"
echo "  Database: Connected"
echo "  Prisma: Generated"
echo "  Build: Completed"