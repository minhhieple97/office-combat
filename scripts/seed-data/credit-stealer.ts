import type { SeedScenario } from "./types";

export const creditStealer = {
  scenario: { slug: "credit-stealer", code: "#02", category: "traxanh", npcType: "traxanh", survivalRatePct: 19 },
  copy: {
    vi: {
      title: "Chị Vy nhận công trước phòng họp",
      subtitle: "Slide tổng kết vừa hiện lên. Tên bạn biến mất khỏi phần đề xuất do bạn làm.",
      npcName: "Chị Vy",
      introNarration: "Phòng họp giao ban lạnh ngắt. Slide bạn làm hai tối hiện lên dưới đúng một cái tên: chị Vy.",
      lootBookRef: "Difficult Conversations, Douglas Stone, Bruce Patton và Sheila Heen",
      lootTitle: "Nhận lại phần việc bằng dữ kiện",
      lootBullets: ["Gọi tên phần mình đã làm bằng một chi tiết người khác kiểm tra được.", "Ghi nhận đóng góp của đồng nghiệp để phần đính chính sát sự thật.", "Chốt tên và phần việc ngay trong biên bản chung."],
      copyTemplate: "Chị Vy ơi, chị bổ sung giúp em vào biên bản nhé. Em phân tích số liệu và đề xuất phương án B, chị tổng hợp deck và trình bày với phòng.",
      copyEmailTemplate: "Chào cả nhà, em xin xác nhận phân công cho đề xuất B. Em phụ trách phân tích và bảng tính. Chị Vy phụ trách tổng hợp slide và trình bày. Em gửi kèm bảng tính để mọi người tiện đối chiếu.",
    },
    en: {
      title: "The credit-stealing coworker",
      subtitle: "The leadership deck is up. Your proposal is on screen with someone else’s name.",
      npcName: "Vivian, your coworker",
      introNarration: "The quarterly review is packed. Your two nights of spreadsheet work just appeared under Vivian’s name.",
      lootBookRef: "Difficult Conversations, Douglas Stone, Bruce Patton and Sheila Heen",
      lootTitle: "Claim your contribution with evidence",
      lootBullets: ["Name your contribution using a detail the team can verify.", "Credit the work your coworker actually did.", "Record both contributions while everyone is looking at the same notes."],
      copyTemplate: "Vivian, can you update the recap? I built the analysis and proposed option B. You prepared the deck and presented it to leadership.",
      copyEmailTemplate: "Hi team, a quick clarification on option B. I built the analysis and workbook, and Vivian prepared and presented the deck. I’ve attached the workbook so everyone can reference the assumptions.",
    },
  },
  rounds: [
    {
      meta: { vi: "Phòng họp giao ban · Slide 12", en: "Quarterly review · Slide 12" },
      reactions: {
        initial: {
          mood: "smug",
          sfxTrigger: "traxanh_chime",
          lines: {
            vi: ["Vâng, em nghĩ ra phương án B khi rà số. Đội mình hỗ trợ nhanh lắm ạ.", "Cứ gọi là đội hỗ trợ. Sếp sẽ nhớ tên người đứng trình bày."],
            en: ["I landed on option B when I reviewed the data. The team was a huge help.", "Call it team support. Leadership will remember who presented it."],
          },
        },
      },
      cards: {
        hard: { delta: [2, -25, 22], lines: { vi: ["Bóc ngay tại chỗ", "Chị nghĩ ra lúc nào? Bảng tính em làm, file còn nguyên lịch sử sửa."], en: ["Call it out", "When did you come up with it? I built the workbook. The edit history is right there."] } },
        soft: { delta: [-8, 14, -22], lines: { vi: ["Cho qua trong họp", "Dạ đúng rồi, chị Vy trình bày tiếp đi ạ."], en: ["Let it slide", "That’s right. Go ahead and finish, Vivian."] } },
        tactical: { delta: [14, 9, 10], lines: { vi: ["Nói phần mình làm", "Em bổ sung phần mô hình em xây. Phương án B tiết kiệm nhất vì bỏ được một bước rà thủ công."], en: ["Explain your analysis", "I can walk us through the model I built. Option B saves the most time because it removes a manual review."] } },
      },
    },
    {
      meta: { vi: "Phòng họp giao ban · Hỏi đáp", en: "Quarterly review · Q&A" },
      reactions: {
        hard: { mood: "shocked", lines: { vi: ["Ơ, chị chỉ nói tóm tắt thôi mà. Có cần soi từng chữ không?", "Cầu trời không ai yêu cầu mở lịch sử sửa."], en: ["Wait, I was just summarizing. Do we need to parse every word?", "I really hope nobody opens the version history."] } },
        soft: { mood: "smug", lines: { vi: ["Cảm ơn em. Nếu ai cần thêm phân tích thì cứ nhắn trực tiếp cho chị.", "Vậy là cả câu hỏi lẫn phần công đều đi qua mình."], en: ["Thanks. If anyone wants more detail on the analysis, send it my way.", "Now I get the follow-up questions and the credit."] } },
        tactical: { mood: "suspicious", lines: { vi: ["Ừ, em lên bảng số. Chị có góp phần gọt phương án cho vừa deadline.", "Em ấy vẫn để phần trình bày cho mình. Chắc đính chính tên cũng không sao."], en: ["Right, you built the model. I helped shape the option so we could meet the deadline.", "They’re still giving me credit for the deck. Sharing the byline is probably fine."] } },
      },
      cards: {
        hard: { delta: [0, -26, 20], lines: { vi: ["Lôi lịch sử sửa ra", "Mọi người chờ em mở lịch sử. Mình đếm từng lần sửa cho rõ."], en: ["Open version history", "Hang on, I’ll pull up every revision so we can count who did what."] } },
        soft: { delta: [-13, 10, -28], lines: { vi: ["Nhường đầu mối", "Dạ có gì chị cứ chuyển em làm thêm. Chị trả lời sếp giúp em."], en: ["Hand over the follow-up", "Just send the extra work to me privately. You can reply to leadership."] } },
        tactical: { delta: [13, 11, 12], lines: { vi: ["Đề nghị ghi hai phần", "Mình ghi rõ trong biên bản nhé. Em làm phân tích và đề xuất, chị tổng hợp deck và trình bày."], en: ["Split the credit", "Can we record both pieces? I did the analysis and proposal, and you built and presented the deck."] } },
      },
    },
    {
      meta: { vi: "Nhóm dự án · Chốt biên bản", en: "Project Slack · Meeting recap" },
      reactions: {
        hard: { mood: "angry", shouldShake: true, lines: { vi: ["Để chị gửi biên bản. Có ý kiến thì comment vào đó.", "Không muốn đôi co nữa, nhưng biên bản vẫn nằm trong tay mình."], en: ["I’ll send the recap. If you have concerns, leave them there.", "At least I’m still the person writing the record."] } },
        soft: { mood: "calm", lines: { vi: ["Chị ghi cả đội hỗ trợ chị. Em thấy vậy gọn hơn đúng không?", "Nếu em ấy gật, biên bản lại không cần nêu tên."], en: ["I’ll say the team supported the work. That’s cleaner, right?", "If they agree, I still don’t have to name anybody."] } },
        tactical: { mood: "impressed", lines: { vi: ["Được, em gửi link bảng tính đi. Chị thêm tên hai đứa trước khi gửi sếp.", "Ghi rõ phần của mình vẫn có tên, còn sếp đỡ mất công hỏi lại."], en: ["Sure, send me the workbook link. I’ll credit both of us before it goes out.", "My part still gets credited and leadership can find the source."] } },
      },
      cards: {
        hard: { delta: [6, -24, 18], lines: { vi: ["Gửi thư chỉ mặt", "Em sẽ gửi lại cả phòng để mọi người biết ai mới làm bản gốc."], en: ["Reply-all with blame", "I’ll tell the whole department who really did the work."] } },
        soft: { delta: [-16, 10, -21], lines: { vi: ["Xóa tên cho êm", "Thôi chị cứ ghi chung, em không cần đứng tên đâu."], en: ["Drop your name", "Team support is fine. I don’t need to be named."] } },
        tactical: { delta: [16, 10, 13], lines: { vi: ["Gửi nguồn chung", "Em thả link bảng tính vào luồng này và ghi rõ phần phân tích của em, phần deck của chị."], en: ["Link the source", "I’ll drop the workbook here with a line on my analysis and your work on the deck."] } },
      },
    },
  ],
} satisfies SeedScenario;
