/** The version of the world file, and the most of each thing one file holds. */
export const WORLD_LIMITS = {
    version: 1,
    people: 50,
    pictures: 60,
    posts: 100,
    comments: 200,
    replies: 50,
    conversations: 200,
    messages: 200,
    transactions: 500,
    reviews: 200,
    reviewText: 4096,
    text: 2000,
    commentText: 1000,
    transferText: 200,
    keys: 100,
} as const
