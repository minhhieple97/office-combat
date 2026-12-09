import type { SeedScenario } from "./types";

export const salaryFreeze = {
  scenario: { slug: "salary-freeze", code: "#03", category: "salary", npcType: "hr", survivalRatePct: 16 },
  copy: {
    vi: {
      title: "Lương đóng băng, KPI vẫn chạy",
      subtitle: "Bạn vượt KPI hai quý. Buổi xét lương mở màn bằng một câu về ngân sách.",
      npcName: "Anh Hùng, giám đốc",
      introNarration: "Hai quý vượt chỉ tiêu, một tập số liệu trên tay. Anh Hùng vừa đặt cốc trà xuống và nhắc đến ngân sách.",
      lootBookRef: "Never Split the Difference, Chris Voss và Tahl Raz",
      lootTitle: "Đổi lời hứa lấy mốc xét lại",
      lootBullets: ["Xác nhận ràng buộc ngân sách và hỏi ràng buộc đó hết khi nào.", "Chọn một chỉ số cụ thể để làm chuẩn xét lại cùng người có quyền quyết.", "Gửi email ghi ngày hẹn, điều kiện và phương án thay thế trong thời gian chờ."],
      copyTemplate: "Anh Hùng ơi, em tổng hợp số liệu hai quý và gửi anh trước 16 giờ. Anh cho em xin mốc xét lại trong tháng 6 và tiêu chí để trình duyệt nhé.",
      copyEmailTemplate: "Chào anh Hùng, em xác nhận ngày 15/6 mình xem lại mức lương theo phạm vi vai trò và kết quả hai quý. Em sẽ chuẩn bị số liệu giữ chân khách hàng. Nhờ anh cho em biết ai sẽ phê duyệt để em mời đúng người vào lịch.",
    },
    en: {
      title: "The budget-freeze salary review",
      subtitle: "You beat target two quarters running. Your director opens the review with a budget freeze.",
      npcName: "Hugh, your director",
      introNarration: "You’ve got two quarters of results and one page of notes. Hugh sits down with coffee and says the budget is frozen.",
      lootBookRef: "Never Split the Difference, Chris Voss and Tahl Raz",
      lootTitle: "Trade a vague promise for a review date",
      lootBullets: ["Acknowledge the budget constraint and ask when it ends.", "Agree on a measurable review criterion and identify the approver.", "Confirm the review date and any interim options by email."],
      copyTemplate: "I’ll send the two-quarter results by four. Could we agree on a June review date and what evidence the approver will need?",
      copyEmailTemplate: "Hi Hugh, confirming that we’ll revisit compensation on June 15 using the scope of my role and results from the past two quarters. I’ll bring the retention figures. Please let me know who should join as the approver.",
    },
  },
  rounds: [
    {
      meta: { vi: "Phòng họp nhỏ · Xét lương", en: "Small conference room · Compensation review" },
      reactions: {
        initial: {
          mood: "calm",
          lines: {
            vi: ["Anh ghi nhận kết quả. Nhưng năm nay công ty đóng băng ngân sách tăng lương.", "Nói ngân sách trước để khỏi phải nói mình có xin ngoại lệ được hay không."],
            en: ["The results are good. But we’re under a compensation freeze this year.", "Lead with the freeze and maybe they won’t ask whether exceptions exist."],
          },
        },
      },
      cards: {
        hard: { delta: [3, -26, 21], lines: { vi: ["Đòi câu trả lời ngay", "Không tăng thì anh nói thẳng để em tính đường đi. Đừng nói chuyện ngân sách nữa."], en: ["Demand an answer", "If there’s no raise, tell me right now so I can plan my exit. I’ve heard enough about the budget."] } },
        soft: { delta: [-14, 15, -18], lines: { vi: ["Dạ, em thông cảm", "Dạ, em hiểu. Khi nào ổn anh nhớ giúp em là được."], en: ["Leave it for later", "I get it. Just keep me in mind whenever things improve."] } },
        tactical: { delta: [14, 8, 11], lines: { vi: ["Hỏi phạm vi đóng băng", "Em hiểu ngân sách đang đóng. Chủ trương này có mốc xem lại hoặc ngoại lệ theo phạm vi vai trò không anh?"], en: ["Clarify the freeze", "I understand the budget is frozen. When is that decision reviewed, and are role-scope changes handled separately?"] } },
      },
    },
    {
      meta: { vi: "Phòng họp nhỏ · Hai quý kết quả", en: "Small conference room · Two quarters of results" },
      reactions: {
        hard: { mood: "suspicious", lines: { vi: ["Nếu em đã tính nghỉ thì nói rõ. Mình khỏi mất thời gian bàn tiếp.", "Mình chưa hề định hỏi HR, giờ lại phải lo giữ người."], en: ["If you’ve already decided to leave, tell me. We don’t need to keep discussing this.", "I hadn’t planned on asking HR. Now I might have a retention problem."] } },
        soft: { mood: "smug", lines: { vi: ["Cảm ơn em đã hiểu. Tiện đây quý sau em nhận thêm nhóm khách lớn nhé.", "Đề nghị tăng lương vừa biến mất, phần việc mới thì vẫn phải giao."], en: ["Thanks for understanding. While we’re here, I’d like you to take the enterprise accounts next quarter.", "The raise is off the agenda and I still get to assign the new work."] } },
        tactical: { mood: "suspicious", lines: { vi: ["Giữa tháng 6 có rà lại. Anh có thể trình trường hợp đổi vai trò, nhưng cần số liệu đủ rõ.", "HR sẽ hỏi khách giữ được và việc mới em ấy đang làm, chứ không chỉ hỏi KPI."], en: ["We review it in mid-June. I can put forward a role-scope case, but I need evidence I can use.", "HR will ask about retention and new responsibilities. Hitting target alone won’t do it."] } },
      },
      cards: {
        hard: { delta: [-4, -25, 20], lines: { vi: ["So lương đồng nghiệp", "Em biết người khác được tăng. Nếu anh không xử lý, em sẽ hỏi thẳng HR."], en: ["Compare salaries", "I know other people got raises. If you won’t deal with it, I’ll go straight to HR."] } },
        soft: { delta: [-19, 12, -25], lines: { vi: ["Nhận việc mới vô điều kiện", "Dạ, em nhận nhóm khách mới. Chuyện lương mình bỏ qua đợt này ạ."], en: ["Take on more for free", "I can take the new accounts. Let’s drop the compensation discussion for now."] } },
        tactical: { delta: [13, 10, 12], lines: { vi: ["Nêu dữ kiện có thể trình", "Hai quý qua em giữ 96% khách và nhận nhóm khách lớn. Con số giữ chân và phạm vi mới có đủ để anh trình không?"], en: ["Give him a usable case", "I retained 96% of accounts over the last two quarters and took over enterprise renewals. Would that support a role-scope review?"] } },
      },
    },
    {
      meta: { vi: "Phòng họp nhỏ · Chốt bước tiếp theo", en: "Small conference room · Next steps" },
      reactions: {
        hard: { mood: "angry", shouldShake: true, sfxTrigger: "boss_slam", lines: { vi: ["Anh không bàn lương người khác. Nếu cần gì ở anh, đề nghị một việc cụ thể.", "Chỉ còn vài phút. Nếu có mốc hợp lý thì mình vẫn chốt được."], en: ["I won’t discuss anyone else’s pay. If you need something from me, make a specific request.", "We have a few minutes left. A concrete date would get this back on track."] } },
        soft: { mood: "calm", lines: { vi: ["Được rồi. Chuyện lương để kỳ sau tính nhé.", "Không có ngày hẹn, nên cũng không phải xếp lịch."], en: ["Sounds good. We’ll pick up compensation next cycle.", "No date means this won’t end up on my calendar."] } },
        tactical: { mood: "impressed", lines: { vi: ["Số liệu đó đủ để anh mở hồ sơ. Em muốn chốt ngày nào để anh mời HR?", "Nói rõ ngày thì mình có lý do giữ chỗ trên lịch HR."], en: ["That’s enough to start a review. What date should I put on the calendar with HR?", "Once we have a date, I can actually get time on HR’s calendar."] } },
      },
      cards: {
        hard: { delta: [-10, -23, 22], lines: { vi: ["Đặt tối hậu thư", "Anh cho em số mới trong tuần này. Không có thì em xin nghỉ."], en: ["Set an ultimatum", "Give me a new number this week or I’m handing in my notice."] } },
        soft: { delta: [-22, 12, -18], lines: { vi: ["Đợi anh nhớ", "Lúc nào có tin anh nhắn em cũng được, em chờ."], en: ["Wait for a message", "Just let me know whenever you hear something. I can wait."] } },
        tactical: { delta: [16, 12, 12], lines: { vi: ["Đưa ngày vào lịch", "Em gửi anh số liệu chiều nay. Mình đặt lịch ngày 15/6 cùng HR để quyết phần lương theo vai trò nhé."], en: ["Book the next review", "I’ll send the figures this afternoon. Can we book June 15 with HR to review pay against the role’s current scope?"] } },
      },
    },
  ],
} satisfies SeedScenario;
