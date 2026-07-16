import type { CollectionConfig } from 'payload'

import { authenticated } from '../../access/authenticated'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: authenticated,
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'email'],
    useAsTitle: 'name',
  },
  auth: true,
  // 👇 Yahan endpoints array add kar diya hai bulk entry ke liye
  endpoints: [
    {
      path: '/seed-bulk-users',
      method: 'get',
      handler: async (req) => {
        const payload = req.payload
        
        for (let i = 1; i <= 20; i++) {
          try {
            await payload.create({
              collection: 'users',
              data: {
                name: `Employee ${i}`,
                email: `employee${i}@taskapi.com`,
                password: 'Password@123', // Sabka common default password
              },
            })
          } catch (err) {
            continue // Agar koi duplicate email ho toh skip karke aage badhe
          }
        }

        return Response.json({ message: '20 Dummy Users successfully injected into Database! 🚀' })
      },
    },
  ],
  fields: [
    {
      name: 'name',
      type: 'text',
    },
  ],
  timestamps: true,
}