import type { SeedScenario } from "./types";

export const lateNightPing = {
  scenario: { slug: "late-night-ping", code: "#01", category: "boss", npcType: "boss", survivalRatePct: 24 },
  copy: {
    vi: {
      title: "Tin nhắn Zalo lúc 22:30",
      subtitle: "Tối thứ Sáu, sếp nhờ sửa gấp file họp thứ Hai.",
      npcName: "Sếp Minh",
      introNarration: "22 giờ 30 tối thứ Sáu. Bạn vừa đắp mặt nạ thì nhóm Zalo công ty nổ ba tiếng ting.",
      lootBookRef: "Getting to Yes, Roger Fisher, William Ury và Bruce Patton",
      lootTitle: "Chốt việc, giữ giờ nghỉ",
      lootBullets: [
        "Hỏi việc sẽ được dùng lúc nào để phân biệt gấp thật và gấp theo thói quen.",
        "Nêu hai lựa chọn có giờ bàn giao cụ thể và nói rõ phần nào làm trước.",
        "Nhắn lại một câu xác nhận để cả nhóm biết ai làm gì, vào lúc nào.",
      ],
      copyTemplate: "Anh Minh ơi, em có thể rà slide quyết định trước 9 giờ thứ Hai. Nếu khách cần xem tối nay, anh gửi giúp em đúng slide cần chốt để em kiểm tra phần đó trước nhé.",
      copyEmailTemplate: "Chào anh Minh, em xác nhận sẽ gửi slide quyết định trước 9 giờ thứ Hai, phần phụ lục vào lúc 10 giờ. Nếu khách cần một slide tối nay, anh chỉ giúp em số slide và hạn gửi. Cảm ơn anh.",
    },
    en: {
      title: "The 10:30 PM Slack ping",
      subtitle: "It is Friday night. Your manager wants the Monday deck fixed immediately.",
      npcName: "Marcus, your manager",
      introNarration: "It’s 10:30 on Friday. Your takeout just arrived and Slack has other plans.",
      lootBookRef: "Getting to Yes, Roger Fisher, William Ury and Bruce Patton",
      lootTitle: "Keep your weekend and make the deadline",
      lootBullets: [
        "Ask when the work will be used to distinguish a deadline from a preference.",
        "Offer two concrete delivery times and say what each option includes.",
        "Confirm the owner, deliverable, and deadline in the same thread.",
      ],
      copyTemplate: "I can review the decision slides before 9 Monday. If the client needs something tonight, send me the exact slide and I’ll check that piece first.",
      copyEmailTemplate: "Hi Marcus, I’ll send the decision slides before 9 a.m. Monday and the appendix by 10. If the client needs a slide tonight, please send the slide number and deadline. Thanks.",
    },
  },
  rounds: [
    {
      meta: { vi: "Zalo công ty · 22:30", en: "Team Slack · 10:30 PM" },
      reactions: {
        initial: {
          mood: "calm",
          sfxTrigger: "zalo_ping",
          lines: {
            vi: ["Em mở máy sửa giúp anh cái deck. Chút xíu thôi, sáng thứ Hai họp rồi.", "Cứ nói chút xíu. Nếu em ấy nhận thì khỏi phải hỏi khách slide nào quan trọng."],
            en: ["Can you open the deck and fix it tonight? Should take five minutes. We present Monday.", "If they say yes, I won’t have to ask the client which slides they actually need."],
          },
        },
      },
      cards: {
        hard: {
          delta: [-4, -27, 24],
          lines: { vi: ["Tắt máy rồi", "Giờ này em nghỉ rồi. Ai hứa với khách thì tự sửa giúp."], en: ["Laptop is closed", "I’m off the clock. Whoever promised it can fix it."] },
        },
        soft: {
          delta: [12, 13, -27],
          lines: { vi: ["Dạ, em mở máy", "Dạ anh cứ gửi hết, em xử lý trong tối nay."], en: ["I’m logging on", "Sure, send it all over. I’ll get it done tonight."] },
        },
        tactical: {
          delta: [12, 9, 11],
          lines: { vi: ["Hỏi hạn thật", "Anh cần gửi khách tối nay hay chỉ cần có trước buổi họp thứ Hai ạ?"], en: ["Find the deadline", "Does the client need it tonight, or do we need it ready before Monday’s meeting?"] },
        },
      },
    },
    {
      meta: { vi: "Zalo công ty · 22:32", en: "Team Slack · 10:32 PM" },
      reactions: {
        hard: { mood: "angry", shouldShake: true, sfxTrigger: "boss_slam", lines: { vi: ["Team đang kẹt, em nhắn kiểu đó để cả nhóm đọc à?", "Mình bị nói thẳng trước nhóm. Phải đổi sang chuyện thái độ."], en: ["The team is stuck. Did you have to say it in the main channel?", "That was public. If I make this about tone, I don’t have to explain the deadline."] } },
        soft: { mood: "smug", lines: { vi: ["Tốt. Em thêm phụ lục số liệu và rà lại font luôn nhé.", "Đã mở máy thì thêm hai việc nữa cũng tiện."], en: ["Great. Add the data appendix and tidy the formatting while you’re in there.", "If they’re already online, I can slide two more tasks in."] } },
        tactical: { mood: "suspicious", lines: { vi: ["Chủ yếu để thứ Hai. Nhưng anh muốn có gì đó để trả lời khách tối nay.", "Có một slide quyết định là đủ. Mình chưa hỏi rõ từ đầu."], en: ["Mostly Monday. I’d like to have something to send back to the client tonight, though.", "One decision slide would cover it. I should have found that out first."] } },
      },
      cards: {
        hard: {
          delta: [-7, -26, 19],
          lines: { vi: ["Bẻ lại trong nhóm", "Lịch không đổi thì em không có lý do ngồi làm tối thứ Sáu."], en: ["Push back in public", "The meeting hasn’t moved, so there’s no reason for me to work Friday night."] },
        },
        soft: {
          delta: [9, 12, -26],
          lines: { vi: ["Nhận cả phụ lục", "Dạ, em rà luôn từng trang cho chắc, có gì em gửi anh khuya nay."], en: ["Take the appendix too", "Of course. I’ll go through every slide and send it over whenever I finish."] },
        },
        tactical: {
          delta: [14, 9, 12],
          lines: { vi: ["Tách việc gấp", "Anh chỉ giúp em slide khách đang chờ. Phụ lục em gửi riêng sáng thứ Hai."], en: ["Split the request", "Point me to the slide the client is waiting for. I can send the appendix separately on Monday morning."] },
        },
      },
    },
    {
      meta: { vi: "Zalo công ty · 22:35", en: "Team Slack · 10:35 PM" },
      reactions: {
        hard: { mood: "suspicious", lines: { vi: ["Thôi, nói rõ sáng thứ Hai anh sẽ nhận được gì.", "Mình vẫn cần một cam kết để khỏi lỡ giờ họp."], en: ["Fine. Tell me exactly what I’ll have Monday morning.", "I still need a commitment before the meeting."] } },
        soft: { mood: "smug", lines: { vi: ["Chốt nhé. Lần sau có việc cuối tuần anh cứ nhắn em.", "Có người trực cuối tuần mặc định rồi."], en: ["Good. I’ll ping you the next time something comes up on a weekend.", "I guess I have weekend coverage now."] } },
        tactical: { mood: "impressed", lines: { vi: ["Được. Anh gửi slide 4; phần còn lại em chốt giờ giúp anh.", "Tách slide 4 ra thì khách có câu trả lời mà cả nhóm vẫn được nghỉ."], en: ["That works. I’ll send slide four. Can you confirm the timing for the rest?", "That gets the client an answer without pulling the whole team online."] } },
      },
      cards: {
        hard: {
          delta: [-5, -23, 18],
          lines: { vi: ["Chốt một câu cộc", "Thứ Hai em xem. Anh đừng nhắn em tối thứ Sáu nữa."], en: ["Shut down the thread", "I’ll look Monday. Please don’t message me on Friday nights again."] },
        },
        soft: {
          delta: [8, 10, -24],
          lines: { vi: ["Hứa trực cuối tuần", "Dạ cần gì anh nhắn, em để điện thoại bên cạnh cả cuối tuần."], en: ["Stay on call", "Just message me if anything comes up. I’ll keep my phone on all weekend."] },
        },
        tactical: {
          delta: [15, 10, 12],
          lines: { vi: ["Nhắn lại cam kết", "Em kiểm slide 4 trong 10 phút. Em gửi nhóm phần còn lại trước 9 giờ sáng thứ Hai."], en: ["Confirm the handoff", "I’ll check slide four in the next ten minutes. The team will have the rest before 9 on Monday."] },
        },
      },
    },
  ],
} satisfies SeedScenario;
