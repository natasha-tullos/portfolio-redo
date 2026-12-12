// Every object's story. scripts/narrate.mjs records each page in Natasha's
// voice clone, so after editing text here, run `node scripts/narrate.mjs`.
const stories = {
  recorder: {
    title: 'Recording shelf',
    pages: ["Want to hear these stories in my AI voice clone? Turn on narration, and everything you visit around the rooms will be read to you."]
  },
  book: { title: 'On my desk', pages: ["Ah, I'm still reading Clean Architecture by Robert C. Martin"] },
  cabinet: { title: 'Treat cabinet', pages: ['Brazos... is asking for snacks from the treat cabinet again.'] },
  chest: { title: 'Keepsake chest', pages: ["I collect music boxes and have been since I was a young child. I also keep a flash drive an old manager gave me once that has videos on how to improve as an engineer that I've been very grateful for and go back to listen to. I have other hidden keepsakes here as well, like photos of my old classmates and I from my coding bootcamp days."] },
  plant: { title: 'Jalapeño plant', pages: ["I hope I can keep the jalapeño plant that my friend gave me alive 😅"] },
  cake: { title: 'Cheesecake', pages: ["I wonder what I should make next... ❤️"] },
  coffee: { title: 'Coffee cup', pages: ["Gosh, I truly love Addison Coffee Roasters, I should order more coffee beans from them soon ❤️"] },
  desk: { title: 'Interview', pages: ["Would you like to interview my AI voice clone?"] },
  shelf: {
    title: 'Hobby shelf',
    pages: ["Some of my hobbies includes working out, I really love strength training and doing cardio on my stationary bike. I knit and crochet, currently I'm knitting my husband a T-Shirt. I enjoy baking a variety of things like cheesecakes, cookies, breads, etc. I enjoy hanging out with friends and trying new things. I enjoy playing video games too, currently it's Super Fantasy Kingdom and Alien Isolation with my husband, next it's probably going to be Graveyard Keeper 2."]
  },
  door: {
    title: 'Front door',
    pages: ["Onto new adventures! If you're looking for a software engineer, here's how you can find me on my adventure."],
    links: [['LinkedIn', 'https://www.linkedin.com/in/natasha-tullos/'], ['GitHub', 'https://github.com/natasha-tullos']]
  }
};
