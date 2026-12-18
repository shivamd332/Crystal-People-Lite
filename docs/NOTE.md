# Why I used AI this way, and what I would improve

**The problem I picked**

In a monthly review, giving scores is easy. Writing a good comment is the hard part. A manager with 20 people is always in a hurry, so comments end up like "good work, keep it up". Sometimes the scores and the comment also don't match. Then the employee gets no real feedback.

**What I built**

I added a small AI helper for the manager. The manager gives the scores and types some rough notes. Then the AI does two things:

1. Writes a draft comment, using only the notes the manager gave.
2. Checks the review and shows a warning if something looks wrong. For example: the score doesn't match the notes, the score dropped a lot from last month, the notes are too short to be useful, or the comment talks about the person instead of the work.

The manager can edit the comment and then submit it. The AI never saves anything on its own.

For employees, I added one button: "Summarise my progress". It reads their past reviews and tells them in a few lines if they are improving, and what to focus on next month.

**Why I did it this way**

I didn't want to add a chatbot just to show AI. I wanted it to help in the work the manager is already doing, and make the feedback better. I also added a few safety rules:

- The AI can only use what the manager wrote, so it should not make up things.
- The score difference from last month is calculated in code, not by the AI.
- The API key is kept on the server, not in the browser.
- If the AI fails, the manager can still write the review by hand.
- I save an `ai_assisted` field with each review, so we can later see how much it is used.

**What I would improve with more time**

- Add proper login (Supabase Auth) and rules so employees can see only their own reviews.
- Test the AI warnings on some sample reviews to check how often they are right.
- Add a team view for the manager, to see who is going down across the team.
- Add rate limiting on the AI endpoint, and write tests.
