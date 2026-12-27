# Everyone In

Live icebreaker games for big Zoom meetings. You share one screen, and everybody plays from a link in the chat. No accounts or downloads for guests.

Games: Iwas Host (don't pick what the host picks), Quiz, This or that, People bingo, Two truths and a lie, Draw and guess, Pick someone.

## Put it online (Render)

1. Make a free account at github.com. Create a new **private** repository, choose "uploading an existing file", and drag in everything from this folder.
2. Make an account at render.com and connect your GitHub.
3. Choose **New > Blueprint** and pick the repository. When it asks for `HOST_PIN`, type a PIN only you know.
4. When it finishes, Render shows your address. Open that address with `/host` on the end.

**Using Vercel?** Not with this version. Vercel can place people from the same room on different servers and closes live connections at its time limit. This app needs one always-on server.

Comfortable with git? Run this in the folder instead of step 1's upload, using your own repository address:

    git init -b main
    git add .
    git commit -m "Everyone In"
    git remote add origin https://github.com/YOU/everyone-in.git
    git push -u origin main

Every later push updates the live site. Do not push during a meeting, because the restart closes open rooms.

Any host that runs Node 18 or newer and allows WebSockets works too. Run only **one** instance, because rooms live in that server's memory.

## Run a meeting

1. Open `/host` a few minutes early, enter your PIN and name the event.
2. Click **Open screen to share**. In Zoom, share that window only, not your host window: the host window shows the answers.
3. Click **Copy invite for chat** and paste it in the Zoom chat. Paste it again for people who come late.
4. Choose a game, edit the content if you want, and start. The yellow button always does the next step.
5. Click **Save scores** before you close the room.

## Try it on your own computer

Install Node from nodejs.org, open a terminal in this folder, then:

    npm install
    npm start

Open http://localhost:3000/host. Only your own computer can join until you put it online.

## Good to know

- Rooms and scores are kept in memory. If the server restarts or goes to sleep, open rooms are lost.
- Question sets you save stay in the browser you saved them in.
- Render's free plan sleeps after 15 quiet minutes and takes about a minute to wake. Use a paid instance for important events.
- Anyone with the room link can join. Use **Lock room** once everyone is in.

## Settings (environment variables)

| Name | What it does | Default |
| --- | --- | --- |
| HOST_PIN | PIN needed to open a room. If empty, anyone can host | empty |
| MAX_PLAYERS | Most people in one room | 1000 |
| PORT | Port to listen on | 3000 |

## Test your server before a big event

    npm run loadtest -- 300 https://your-address.onrender.com YOUR_PIN

This fills a room with 300 pretend players and reports how quickly they got a question.
