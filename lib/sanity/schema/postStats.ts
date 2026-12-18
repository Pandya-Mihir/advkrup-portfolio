import { defineField, defineType } from 'sanity'

/**
 * View and like counts for one blog post, kept apart from the post itself so
 * a visitor's like never touches (or races with) the editor's document.
 *
 * Written only by /api/post-stats; read-only in the Studio. One document per
 * post, id `postStats-<slug>`, created on the post's first view.
 */
export const postStats = defineType({
  name: 'postStats',
  title: 'Post Stats',
  type: 'document',
  readOnly: true,
  fields: [
    defineField({
      name: 'post',
      title: 'Post',
      type: 'reference',
      to: [{ type: 'blogPost' }],
      // Weak, so a post can still be deleted while its counts exist.
      weak: true,
    }),
    defineField({ name: 'slug', title: 'Slug', type: 'string' }),
    defineField({
      name: 'views',
      title: 'Views',
      type: 'number',
      description: 'Visits, counted at most once per browser per day.',
    }),
    defineField({
      name: 'likes',
      title: 'Likes',
      type: 'number',
      description: 'One per browser; a reader can take theirs back.',
    }),
  ],
  preview: {
    select: { title: 'post.title', slug: 'slug', views: 'views', likes: 'likes' },
    prepare: ({ title, slug, views, likes }) => ({
      title: title || slug,
      subtitle: `${views ?? 0} views · ${likes ?? 0} likes`,
    }),
  },
})
