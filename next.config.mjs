/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client'],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      const prev = Array.isArray(config.externals)
        ? config.externals
        : [config.externals].filter(Boolean)
      config.externals = [
        ...prev,
        ({ request }, callback) => {
          if (request?.startsWith('node:')) {
            return callback(null, 'commonjs ' + request.slice(5))
          }
          callback()
        },
      ]
    }
    return config
  },
  async rewrites() {
    return [{ source: '/uploads/:path*', destination: '/api/uploads/:path*' }]
  },
}

export default nextConfig
