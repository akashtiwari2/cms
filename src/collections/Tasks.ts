import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

export const Tasks: CollectionConfig = {
  slug: 'tasks',
  admin: {
    useAsTitle: 'title',
  },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  hooks: {
    beforeChange: [
      ({ data, operation, originalDoc }) => {
        if (operation === 'create') {
          if (data.status === 'done') {
            data.completedAt = new Date().toISOString()
          }
        } else if (operation === 'update') {
          if (data.status && data.status === 'done' && originalDoc?.status !== 'done') {
            data.completedAt = new Date().toISOString()
          } else if (data.status && data.status !== 'done' && originalDoc?.status === 'done') {
            data.completedAt = null
          }
        }
        return data
      },
    ],
  },
  endpoints: [
    {
      path: '/seed-bulk-tasks',
      method: 'get',
      handler: async (req) => {
        const payload = req.payload

        // 1. Database se saare users ko pull kiya
        const usersResult = await payload.find({
          collection: 'users',
          limit: 50,
        })

        const users = usersResult.docs

        if (users.length === 0) {
          return Response.json({ error: 'Pehle users seed karo bhai!' }, { status: 400 })
        }

        const statuses = ['todo', 'in-progress', 'done']
        const priorities = ['low', 'medium', 'high']
        type TagType = 'bug' | 'feature' | 'documentation' | 'testing' | 'refactor'
        const sampleTags: TagType[][] = [
          ['bug'],
          ['feature'],
          ['documentation'],
          ['refactor'],
          ['testing'],
        ]

        // 2. Loop chalakar 30 dynamic tasks inject karenge (Clean Text Format)
        for (let i = 1; i <= 30; i++) {
          const randomUser = users[Math.floor(Math.random() * users.length)]
          const randomCreator = users[Math.floor(Math.random() * users.length)]
          const randomStatus = statuses[Math.floor(Math.random() * statuses.length)]
          const randomPriority = priorities[Math.floor(Math.random() * priorities.length)]
          const randomTags = sampleTags[Math.floor(Math.random() * sampleTags.length)]
          const randomEstimatedHours = Math.floor(Math.random() * 8) + 1
          const completedAt = randomStatus === 'done' ? new Date().toISOString() : null
          const randomDaysInFuture = Math.floor(Math.random() * 15) + 1
          const dueDate = new Date(
            Date.now() + randomDaysInFuture * 24 * 60 * 60 * 1000,
          ).toISOString()

          await payload.create({
            collection: 'tasks',
            data: {
              title: `Automated Task No. ${i}: Optimize System Operations`,
              status: randomStatus as 'todo' | 'in-progress' | 'done',
              assignedTo: randomUser.id,
              createdBy: randomCreator.id,
              priority: randomPriority as 'low' | 'medium' | 'high',
              tags: randomTags,
              estimatedHours: randomEstimatedHours,
              dueDate,
              completedAt,
              isArchived: false,
              // Lexical dynamic structure standard clean implementation:
              description: {
                root: {
                  type: 'root',
                  children: [
                    {
                      type: 'paragraph',
                      children: [
                        {
                          text: `This is an automated description for task number ${i}.`,
                        },
                      ],
                      direction: 'ltr',
                      format: '',
                      indent: 0,
                      version: 1,
                    },
                  ],
                  direction: 'ltr',
                  format: '',
                  indent: 0,
                  version: 1,
                },
              },
            },
          })
        }

        return Response.json({
          message: '30 Dynamic Tasks successfully generated and assigned! 🎯',
        })
      },
    },
    // Tasks.ts ke endpoints array ke andar, seed-bulk-tasks ke niche:
    {
      path: '/mark-all-done',
      method: 'post',
      handler: async (req) => {
        const payload = req.payload

        // 1. Request body se userId nikalte hain
        const body = (await req.json?.()) as { userId?: string | number }
        const userId = body?.userId

        if (!userId) {
          return Response.json({ error: 'userId bhejna zaroori hai bhai!' }, { status: 400 })
        }

        // 2. Database mein mass update query chalayenge
        const updatedTasks = await payload.update({
          collection: 'tasks',
          where: {
            and: [{ assignedTo: { equals: userId } }, { status: { not_equals: 'done' } }],
          },
          data: {
            status: 'done',
            completedAt: new Date().toISOString(),
          },
        })

        return Response.json({
          message: `User ke pending tasks successfully close ho gaye!`,
          updatedCount: updatedTasks.docs.length,
        })
      },
    },
  ],
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'description',
      type: 'richText',
      editor: lexicalEditor({}),
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'todo',
      options: [
        { label: 'To Do', value: 'todo' },
        { label: 'In Progress', value: 'in-progress' },
        { label: 'Done', value: 'done' },
      ],
      required: true,
    },
    {
      name: 'assignedTo',
      type: 'relationship',
      relationTo: 'users',
      hasMany: false,
    },
    {
      name: 'priority',
      type: 'select',
      defaultValue: 'medium',
      options: [
        { label: 'Low', value: 'low' },
        { label: 'Medium', value: 'medium' },
        { label: 'High', value: 'high' },
      ],
      required: true,
    },
    {
      name: 'dueDate',
      type: 'date',
      required: true,
    },
    {
      name: 'tags',
      type: 'select',
      hasMany: true,
      options: ['bug', 'feature', 'documentation', 'testing', 'refactor'],
    },
    {
      name: 'estimatedHours',
      type: 'number',
      min: 1,
      max: 24,
      defaultValue: 1,
    },
    {
      name: 'completedAt',
      type: 'date',
      admin: {
        readOnly: true,
      },
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'isArchived',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        hidden: true,
      },
      access: {
        create: () => false,
        update: () => false,
      },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
    },
  ],
}
