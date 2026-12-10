import type { SeedScenario } from "./seed-data/types";

type Card = SeedScenario["rounds"][number]["cards"]["hard"];
type Reaction = SeedScenario["rounds"][0]["reactions"]["initial"];

function card(delta: Card["delta"], vi: Card["lines"]["vi"], en: Card["lines"]["en"]): Card {
  return { delta, lines: { vi, en } };
}

function reaction(mood: Reaction["mood"], vi: Reaction["lines"]["vi"], en: Reaction["lines"]["en"]): Reaction {
  return { mood, shouldShake: mood === "angry", lines: { vi, en } };
}

export const expansionScenarios = [
  {
    scenario: { slug: "cc-all", code: "#04", category: "boss", npcType: "boss", survivalRatePct: 22 },
    expansion: {
      format: "group-chat", topic: "scope", perk: "paper-trail",
      witness: { npcType: "hr", name: { vi: "Giám đốc Lan", en: "Lan, the director" } },
      twist: {
        focus: "boundary", style: "hard",
        text: { vi: "Chị Lan vào nhóm, hỏi đích danh ai phụ trách file.", en: "Lan joins the chat and asks who owns the file." },
      },
      stampTitles: {
        vi: {
          EMPTY_HANDED: "File không tới đích", BRIDGE_BURNER: "Ghim tên, mất lòng", YES_MAN: "Ôm trọn file Sales",
          SURVIVOR: "Giao kịp, còn vướng", MASTER_NEGOTIATOR: "Đúng người, đúng hạn",
        },
        en: {
          EMPTY_HANDED: "Missed the handoff", BRIDGE_BURNER: "Reply-all fallout", YES_MAN: "Stuck with the file",
          SURVIVOR: "Sent with strings", MASTER_NEGOTIATOR: "Owner named, file sent",
        },
      },
    },
    copy: {
      vi: {
        title: "CC cả công ty, giao mình em",
        subtitle: "File của Sales, hạn của sếp, tên bạn nằm ở ô phụ trách.",
        npcName: "Anh Phú",
        introNarration: "Trưởng phòng Sales tag bạn giữa nhóm liên phòng ban. Chữ ‘nhờ’ đi kèm một hạn chót.",
        lootBookRef: "Hồ sơ liên phòng ban",
        lootTitle: "Bảng giao việc có tên",
        lootBullets: [
          "Ghi tên người chịu trách nhiệm chốt số liệu.",
          "Tách phần hỗ trợ khỏi phần bàn giao chính.",
          "Xin duyệt thứ tự ưu tiên trước khi dời việc đang chạy.",
        ],
        copyTemplate: "Sales chốt số liệu và gửi file giúp em trước 14h nhé. Em rà mẫu trong 15 phút. Nếu em cần nhận luôn phần Sales, nhờ hai anh chị chốt việc nào trong lịch hôm nay được dời.",
        copyEmailTemplate: "Em xác nhận Sales phụ trách số liệu và bản giao. Em hỗ trợ rà mẫu lúc 14h. Nếu cần đổi người phụ trách, nhờ anh Phú và quản lý của em xác nhận phạm vi cùng việc được dời.",
      },
      en: {
        title: "CC everyone, assign it to me",
        subtitle: "Sales has the file. Your name is on the deadline.",
        npcName: "Phu, Sales lead",
        introNarration: "The Sales lead tags you in the cross-team chat. The favor already has a due date.",
        lootBookRef: "Cross-team handoff file",
        lootTitle: "Put an owner on the handoff",
        lootBullets: [
          "Name the person who signs off on the numbers.",
          "Spell out which part you can help with.",
          "Get approval before moving work on your own schedule.",
        ],
        copyTemplate: "Can Sales send the final figures by 2? I can check the format in 15 minutes. If you need me to own the whole thing, please agree with my manager on what can move.",
        copyEmailTemplate: "Sales owns the figures and the handoff. I’ll review the format at 2 p.m. If ownership needs to change, please confirm the scope and the work my manager can move.",
      },
    },
    rounds: [
      {
        meta: { vi: "Nhóm liên phòng ban · 10:05", en: "Cross-team chat · 10:05" },
        reactions: {
          initial: reaction("smug",
            ["Em làm luôn file dự báo nhé. Bên anh đang chạy số. Chốt trước ba giờ.", "Tag tên em ấy trước. Ai cũng thấy rồi thì khó trả việc."],
            ["Can you do the forecast? Sales is chasing quota. We need it by three.", "Tag them in public. It’s harder to hand it back with everyone watching."]),
        },
        cards: {
          hard: card([-14, -27, 22], ["Trả về Sales", "Đây là file của Sales. Anh chuyển về đúng nhóm giúp em."], ["Send it back", "That forecast belongs to Sales. Please send it to your team."]),
          soft: card([21, 14, -31], ["Ôm luôn file", "Dạ, em lùi việc bên em rồi gửi anh trước ba giờ."], ["Take the whole file", "Sure. I’ll move my own work and send it by three."]),
          tactical: card([11, 7, 13], ["Chia phần việc", "Em rà được mẫu. Phần chốt số liệu bên Sales cử ai ạ?"], ["Split the work", "I can check the format. Who in Sales can sign off on the numbers?"]),
        },
      },
      {
        meta: { vi: "Nhóm liên phòng ban · 10:07", en: "Cross-team chat · 10:07" },
        reactions: {
          hard: reaction("angry", ["Chị Lan vừa vào. Để chị xem việc chung được chuyền tay thế nào.", "Mình nói ‘việc chung’ thì đỡ phải nêu tên người bên Sales."], ["Lan’s here now. She can see how we pass around shared work.", "If I call it shared work, I can skip naming anyone in Sales."]),
          soft: reaction("smug", ["Chị Lan ơi, em ấy nhận file rồi. Em ghi luôn tên em ấy nhé?", "Chị Lan thấy tên rồi thì mình rút tên bên Sales ra được."], ["Lan, they’ve taken the file. Shall I put them down as owner?", "Once Lan sees a name, I can take Sales off the sheet."]),
          tactical: reaction("shocked", ["Chị Lan đang hỏi ai ký số. Bên anh chưa cử người.", "Mấy con số này chưa ai dám ký. Đó mới là việc gấp."], ["Lan wants to know who signs off. Sales hasn’t picked anyone.", "No one wants their name on those figures. That’s the real deadline."]),
        },
        cards: {
          hard: card([3, -12, 16], ["Ghim tên Sales", "Em ghi Sales chốt số, em rà mẫu. Anh Phú xác nhận ngay giúp em."], ["Name the owner", "I’m putting Sales on the figures and me on formatting. Phu, please confirm."]),
          soft: card([22, 13, -27], ["Đứng tên hộ", "Chị Lan ghi em phụ trách nhé. Số liệu em xin sau cũng được."], ["Take ownership", "Put me down as owner, Lan. I can chase the figures later."]),
          tactical: card([1, 18, -8], ["Xin 15 phút", "Cho em 15 phút rà file rồi em nhắn lại ai đang giữ từng phần."], ["Ask for 15 minutes", "Give me 15 minutes to check the file and find who has each piece."]),
        },
      },
      {
        meta: { vi: "Nhóm liên phòng ban · 10:12", en: "Cross-team chat · 10:12" },
        reactions: {
          hard: reaction("suspicious", ["Rồi, bên anh chốt số. Nhưng trễ giờ thì báo chị Lan thế nào?", "Giờ có tên mình trên file rồi. Phải tìm đường giao đúng giờ."], ["Sales will sign off. What do we tell Lan if we’re late?", "My name is on the file now. I’d better get it out on time."]),
          soft: reaction("smug", ["Vậy em nhắc luôn cả ba bạn nhập số rồi gửi chị Lan nhé.", "Giao được file rồi. Tiện thể giao luôn việc đi đòi số."], ["Great. Chase all three inputs, then send the file to Lan.", "The file is off my desk. I’ll throw in chasing the numbers too."]),
          tactical: reaction("impressed", ["Chị Lan đồng ý tách phần. Em nói giúp lúc nào gửi mẫu được?", "Còn mỗi giờ bàn giao. Giờ thì mình phải gọi người bên Sales."], ["Lan’s happy to split it. When can you send the format back?", "All that’s left is to agree a time. I need to call Sales now."]),
        },
        cards: {
          hard: card([-6, -31, 24], ["Rời luồng chat", "Phần em hết rồi. Anh tự báo chị Lan nếu bên anh trễ."], ["Leave the thread", "My part’s done. If Sales runs late, you can tell Lan."]),
          soft: card([6, 27, 3], ["Đỡ đúng một khâu", "Em giữ 15 phút rà mẫu. Anh gửi số trước 14h để kịp cùng chốt nhé."], ["Help with one step", "I’ll keep 15 minutes free for formatting. Send the numbers by two and we can make it."]),
          tactical: card([-13, 13, 20], ["Chờ lịch mới", "Em xin lịch bàn giao mới rồi mới giữ chỗ cho phần rà mẫu."], ["Wait for a new slot", "I’ll book the format check once we have a revised handoff time."]),
        },
      },
    ],
  },
  {
    scenario: { slug: "pip-trap", code: "#05", category: "salary", npcType: "boss", survivalRatePct: 15 },
    expansion: {
      format: "plot-twist", topic: "performance", perk: "read-room",
      witness: { npcType: "hr", name: { vi: "Chị Hạnh · HR", en: "Hanh · HR" } },
      twist: {
        focus: "goal", style: "tactical",
        text: { vi: "HR vào họp. Bản đánh giá mang ngày trước cả kỳ đo.", en: "HR joins. The review is dated before the measurement period." },
      },
      stampTitles: {
        vi: {
          EMPTY_HANDED: "Mất lượt đối chiếu", BRIDGE_BURNER: "Họp sau khỏi mời", YES_MAN: "Ký đủ bộ",
          SURVIVOR: "Lùi ngày chốt", MASTER_NEGOTIATOR: "Biên bản có hai mốc",
        },
        en: {
          EMPTY_HANDED: "No review window", BRIDGE_BURNER: "Meeting went cold", YES_MAN: "Signed the whole stack",
          SURVIVOR: "Review postponed", MASTER_NEGOTIATOR: "Dates on the record",
        },
      },
    },
    copy: {
      vi: {
        title: "Lịch 1:1 có sẵn đơn nghỉ",
        subtitle: "Lịch họp ghi ‘trao đổi nhẹ’. Trong phòng có hai ghế đối diện.",
        npcName: "Chị Mai",
        introNarration: "Chị Mai mời bạn họp riêng. Tệp đầu tiên chị mở mang tên ‘Đơn xin nghỉ’.",
        lootBookRef: "Hồ sơ đánh giá hiệu suất",
        lootTitle: "Xác nhận đã nhận",
        lootBullets: [
          "Tách việc nhận tài liệu khỏi việc đồng ý nội dung.",
          "Xin tiêu chí, kỳ đo và nguồn số liệu bằng văn bản.",
          "Ghi rõ thời điểm gửi phản hồi và buổi trao đổi tiếp theo.",
        ],
        copyTemplate: "Em xác nhận đã nhận bản đánh giá. Chị gửi giúp em tiêu chí, kỳ đo và nguồn số trước buổi họp lại nhé. Em sẽ gửi phần đối chiếu trước thứ Sáu.",
        copyEmailTemplate: "Em xác nhận đã nhận bản đánh giá hôm nay. Nhờ chị gửi bản có kỳ đo, nguồn số và mục tiêu cụ thể. Em sẽ gửi phần đối chiếu trước thứ Sáu. Em chưa đồng ý với kết luận trong bản hiện tại.",
      },
      en: {
        title: "The 1:1 with a resignation form",
        subtitle: "The invite says ‘quick catch-up’. Two chairs face yours.",
        npcName: "Mai, your manager",
        introNarration: "Mai calls you into a 1:1. The first file she opens is a resignation form.",
        lootBookRef: "Performance review file",
        lootTitle: "Confirm receipt only",
        lootBullets: [
          "Confirm you received the document in a separate sentence.",
          "Ask for the criteria, review period, and numbers in writing.",
          "Set a date to respond and book the next conversation.",
        ],
        copyTemplate: "I received the review. Can you send the criteria, review dates, and source figures before we meet again? I’ll send my notes by Friday.",
        copyEmailTemplate: "I received the review today. Please send the review dates, source figures, and specific targets. I’ll send my response by Friday. I haven’t agreed to the current findings.",
      },
    },
    rounds: [
      {
        meta: { vi: "Phòng họp nhỏ · 9:00", en: "Small meeting room · 9:00" },
        reactions: {
          initial: reaction("calm", ["Chị có hai hướng. Vào kỳ theo dõi, hoặc em chủ động nghỉ cho đẹp hồ sơ.", "Đơn đã điền sẵn tên. Mong em ấy chỉ đọc chỗ ký."], ["We can start a PIP, or you can resign and keep the record clean.", "I already put their name on the form. Hopefully they go straight to the signature."]),
        },
        cards: {
          hard: card([11, -9, 23], ["Đẩy đơn lại", "Em không nộp đơn nghỉ. Nếu đây là buổi đánh giá, mình nói về số liệu."], ["Slide it back", "I’m staying. If this is a review, let’s talk about the numbers."]),
          soft: card([-26, 22, -23], ["Cầm bút ký", "Dạ, chị chỉ giúp chỗ ký. Em cũng không muốn làm khó phòng."], ["Pick up the pen", "Sure. Where do I sign? I don’t want to make this harder for the team."]),
          tactical: card([13, 1, 12], ["Xin bản đánh giá", "Chị gửi em xem tiêu chí và kỳ đo trước khi mình bàn bước tiếp theo nhé."], ["Ask for the review", "Can I see the criteria and review dates before we discuss what happens next?"]),
        },
      },
      {
        meta: { vi: "Phòng họp nhỏ · 9:06", en: "Small meeting room · 9:06" },
        reactions: {
          hard: reaction("angry", ["HR vừa vào. Chị sẽ ghi em không hợp tác ký biên bản.", "Em ấy đẩy đơn lại. Phải gộp nó vào chữ ‘hợp tác’."], ["HR’s here. I’ll record that you declined to sign the minutes.", "They pushed the form back. I can make that sound like a cooperation issue."]),
          soft: reaction("smug", ["Chị Hạnh vào rồi. Mình ký luôn tờ đánh giá cho đủ bộ nhé.", "Ký đơn rồi thì chắc chẳng soi ngày trên tờ này."], ["Hanh’s here. Let’s get the review signed while we’re at it.", "Once they sign the first form, they’ll probably skip the date on this one."]),
          tactical: reaction("shocked", ["HR mở bản gốc rồi. Ngày ở góc phải chắc do chị dùng lại mẫu.", "Ngày này còn trước cả lúc giao chỉ tiêu."], ["HR has the original. That date must be from a template I reused.", "It’s dated before I even set the targets."]),
        },
        cards: {
          hard: card([7, -33, 16], ["Chỉ thẳng vào ngày", "Chị đánh giá em trước cả ngày giao chỉ tiêu à? Ghi nguyên câu hỏi vào giúp em."], ["Call out the date", "You rated me before you set my targets? Put that question in the minutes."]),
          soft: card([8, 18, -6], ["Giữ biên bản mở", "Em ghi ‘đã nhận’. Phần đồng ý mình để trống đến lúc đối chiếu nhé."], ["Keep it pending", "I can mark it received. Let’s leave the agreement box blank until we check."]),
          tactical: card([-13, 15, 14], ["Đối chiếu hai mốc", "Chị Hạnh, mình ghi ngày giao chỉ tiêu và ngày lập bản này vào biên bản nhé."], ["Compare the dates", "Hanh, can we record when the targets were set and when this review was drafted?"]),
        },
      },
      {
        meta: { vi: "Phòng họp nhỏ · 9:12", en: "Small meeting room · 9:12" },
        reactions: {
          hard: reaction("suspicious", ["Được, có câu hỏi. Em nói luôn em cần bao nhiêu ngày để trả lời.", "HR đã ghi nguyên văn. Giờ phải chốt lịch cho em ấy."], ["Your question is in there. How many days do you need to respond?", "HR wrote it down verbatim. I have to give them a date now."]),
          soft: reaction("calm", ["Chị Hạnh đồng ý để trống ô đó. Em phản hồi bằng gì?", "Tờ giấy đi ra khỏi phòng rồi. Không sửa tiện tay được nữa."], ["Hanh says we can leave it blank. What will you send us?", "The document is leaving this room. I can’t quietly change it later."]),
          tactical: reaction("impressed", ["Chị gửi lại bản có nguồn số. Em hẹn giúp một buổi đọc chung.", "Dùng bản cũ thì HR hỏi tiếp mất. Phải lấy số đúng kỳ."], ["I’ll send the source figures. Can you book time for us to review them?", "If I reuse the old review, HR will ask again. I need the right period."]),
        },
        cards: {
          hard: card([20, -31, 11], ["Chốt ngay tại bàn", "Chị bỏ bản đánh giá này ngay hôm nay rồi gửi mail xác nhận giúp em."], ["Withdraw it today", "Please withdraw this review today and confirm by email."]),
          soft: card([-32, 12, -27], ["Để chị sửa hộ", "Dạ chị sửa sao cũng được. Em ký hôm nay để đỡ mất công họp lại."], ["Sign and move on", "Make whatever edits you need. I’ll sign today so we can skip another meeting."]),
          tactical: card([14, 12, 9], ["Chốt ngày trả lời", "Em gửi đối chiếu thứ Sáu. Chị cho em lịch đọc chung sau khi có nguồn số nhé."], ["Set a reply date", "I’ll respond Friday. Let’s meet once we have the source figures."]),
        },
      },
    ],
  },
  {
    scenario: { slug: "vip-deadline", code: "#06", category: "boss", npcType: "boss", survivalRatePct: 28 },
    expansion: {
      format: "plot-twist", topic: "deadline", perk: "cover",
      twist: {
        focus: "goal", style: "tactical",
        text: { vi: "Mail gốc hiện ra. Khách chỉ cần một con số trước 17h.", en: "The original email surfaces. The client needs one number by five." },
      },
      stampTitles: {
        vi: {
          EMPTY_HANDED: "Trễ luôn con số", BRIDGE_BURNER: "Toang bàn dự án", YES_MAN: "Đứng tên bản tạm",
          SURVIVOR: "File đi, còn nợ", MASTER_NEGOTIATOR: "Đúng một con số",
        },
        en: {
          EMPTY_HANDED: "Missed the number", BRIDGE_BURNER: "Account team fallout", YES_MAN: "Name on the draft",
          SURVIVOR: "Sent with a caveat", MASTER_NEGOTIATOR: "One number, on time",
        },
      },
    },
    copy: {
      vi: {
        title: "Sếp lỡ hứa với khách VIP",
        subtitle: "Sếp hứa giao báo cáo lúc 17h. Bạn nhận việc lúc 16h18.",
        npcName: "Anh Vinh",
        introNarration: "16h18. Anh Vinh gửi một báo cáo trắng và dặn bạn nhớ giữ uy tín công ty.",
        lootBookRef: "Hồ sơ bàn giao khách VIP",
        lootTitle: "Giao phần khách đang đợi",
        lootBullets: [
          "Đọc yêu cầu gốc của khách trước khi ước lượng.",
          "Giao phần đã kiểm kèm phạm vi sử dụng.",
          "Để người hứa với khách chốt giờ cho phần còn lại.",
        ],
        copyTemplate: "Em gửi doanh thu tháng đã đối soát trước 17h. Phụ lục cần thêm một buổi kiểm. Anh xác nhận giúp khách lịch nhận phụ lục vào 10h sáng mai nhé.",
        copyEmailTemplate: "Doanh thu tháng đã đối soát sẽ được gửi trước 17h hôm nay. Phụ lục đang kiểm và dự kiến gửi lúc 10h ngày mai. Nhờ anh Vinh xác nhận lịch này với khách.",
      },
      en: {
        title: "The VIP promise lands on you",
        subtitle: "The report is due at five. You hear about it at 4:18.",
        npcName: "Vinh, account lead",
        introNarration: "It’s 4:18. Vinh hands you an empty report and asks you to protect the account.",
        lootBookRef: "VIP delivery file",
        lootTitle: "Send what the client needs now",
        lootBullets: [
          "Read the original request before estimating the work.",
          "Send the verified section and explain what it covers.",
          "Ask the account owner to confirm when the rest will arrive.",
        ],
        copyTemplate: "I can send the reconciled monthly revenue by five. The appendix needs another review. Can you tell the client to expect it at 10 tomorrow?",
        copyEmailTemplate: "The reconciled monthly revenue will go out by 5 p.m. today. We expect the appendix to be ready at 10 a.m. tomorrow. Vinh, please confirm the schedule with the client.",
      },
    },
    rounds: [
      {
        meta: { vi: "Bàn dự án · 16:18", en: "Project desk · 4:18 PM" },
        reactions: {
          initial: reaction("smug", ["Anh hứa bản đủ trước 17h. Em thêm chữ ‘final’ vào tên file nhé.", "Chữ ‘final’ gõ mất hai giây. Phần còn lại chắc cũng nhanh."], ["I promised the full report by five. Put ‘final’ in the file name.", "Typing ‘final’ takes two seconds. How long can the rest take?"]),
        },
        cards: {
          hard: card([-24, -28, 24], ["Trả file trắng", "File còn trắng. Anh hứa giờ nào thì anh tự báo lại giờ đó."], ["Hand it back", "The report is empty. You promised five, so tell them it’s moving."]),
          soft: card([17, 20, -5], ["Giữ khách một nhịp", "Em gửi khách giờ cập nhật trước. Anh chuyển em chuỗi mail để em xem họ cần gì."], ["Buy a little time", "I’ll tell them when to expect an update. Forward me the email so I can see what they need."]),
          tactical: card([17, 3, 8], ["Tính giờ làm", "Phụ lục mất hai tiếng để kiểm. Anh cho em xem đúng phần khách đặt trước nhé."], ["Estimate the job", "The appendix takes two hours to check. Can I see what the client asked for first?"]),
        },
      },
      {
        meta: { vi: "Mail khách · 16:24", en: "Client email · 4:24 PM" },
        reactions: {
          hard: reaction("angry", ["Anh chuyển mail rồi. Khách viết có một câu, em đọc đi.", "Mình đã tự hứa thêm phụ lục cho có vẻ chu đáo."], ["I forwarded it. It’s one sentence. Go ahead and read it.", "I offered the appendix myself. Thought it would sound like good service."]),
          soft: reaction("shocked", ["Khách ghi ‘chỉ cần doanh thu tháng’. Sao hồi nãy anh đọc thành báo cáo?", "Chữ ‘chỉ’ nằm ngay đầu dòng. Không đổ cho màn hình được."], ["They wrote ‘just the monthly revenue.’ How did I read that as the full report?", "The word ‘just’ is right there. I can’t blame the screen."]),
          tactical: reaction("suspicious", ["Doanh thu tháng thôi. Nhưng anh đã nhắn họ là có cả phụ lục rồi.", "Mình vẫn có thể gọi báo lại. Chỉ ngại nghe họ hỏi vì sao."], ["They only need monthly revenue. I already told them the appendix was coming too.", "I could call them back. I just don’t want to explain why."]),
        },
        cards: {
          hard: card([-35, -21, 24], ["Chuyển nguyên mail", "Em gửi lại nguyên yêu cầu của khách vào nhóm. Anh giải thích phần phụ lục nhé."], ["Forward the request", "I’ll forward their original request to the team. You can explain the appendix."]),
          soft: card([18, 13, -30], ["Hứa cả phụ lục", "Dạ, em gửi cả hai trước 17h. Chỗ nào chưa đối soát em đánh dấu sau."], ["Promise the appendix", "I’ll send both by five. I can flag the unchecked figures afterward."]),
          tactical: card([10, 15, 13], ["Giao đúng con số", "Em gửi doanh thu đã đối soát trước 17h. Phụ lục em hẹn sáng mai."], ["Send the one number", "I’ll send the checked revenue by five. The appendix can go tomorrow morning."]),
        },
      },
      {
        meta: { vi: "Bàn dự án · 16:41", en: "Project desk · 4:41 PM" },
        reactions: {
          hard: reaction("suspicious", ["Xong chuyện chuyển mail rồi. Ai nhắn khách lịch phụ lục đây?", "Chắc mình phải nhắn. Nhưng cứ hỏi xem em ấy có nhận không."], ["The request is out there now. Who tells the client about the appendix?", "It should be me. I can still ask if they’ll take it."]),
          soft: reaction("smug", ["Em gửi từ mail em nhé. Khách hỏi số nào thì em giải trình luôn.", "Đỡ phải nhấc máy. Trong mail còn có người đứng tên số."], ["Send it from your account. If they question the numbers, you can explain them.", "I can skip the call. The figures will have someone else’s name on them."]),
          tactical: reaction("impressed", ["Khách đồng ý nhận số một dòng. Anh có cần nhắc giờ phụ lục không?", "Có một câu phải nhắn thôi. Tự mình hứa thì tự nhắn vậy."], ["The client’s happy with one number. Do I need to confirm the appendix timing?", "It’s one message. I made the promise, so I can send it."]),
        },
        cards: {
          hard: card([23, -14, 16], ["Trả lời hứa về sếp", "Em ký phần số. Phần phụ lục anh đã hứa thì anh xác nhận giờ mới giúp em."], ["Hand back the promise", "I’ll sign off on the number. Please confirm a new time for the appendix you offered."]),
          soft: card([-28, 18, -24], ["Đứng tên luôn", "Dạ, em gửi cả bản tạm dưới tên em. Khách hỏi thì em trả lời."], ["Put my name on it", "Sure. I’ll send the draft under my name and take any questions."]),
          tactical: card([-18, 11, 12], ["Đợi bản đủ", "Em xin lùi cả con số sang sáng mai để gửi chung một bản."], ["Wait for the full pack", "I’ll ask to hold the number until tomorrow so we can send everything together."]),
        },
      },
    ],
  },
  {
    scenario: { slug: "team-fund", code: "#07", category: "traxanh", npcType: "traxanh", survivalRatePct: 34 },
    expansion: {
      format: "duel", topic: "culture", perk: "cover",
      twist: {
        focus: "rapport", style: "hard",
        text: { vi: "Ảnh hóa đơn hiện lên. Quỹ đang trả luôn tiền bàn tăng hai.", en: "The receipt pops up. The team fund is paying for the afterparty too." },
      },
      stampTitles: {
        vi: {
          EMPTY_HANDED: "Vẫn trả tiền tăng hai", BRIDGE_BURNER: "Mất ghế bàn trưa", YES_MAN: "Tháng sau copy cột",
          SURVIVOR: "Quỹ còn, bill còn", MASTER_NEGOTIATOR: "Đi đâu trả đó",
        },
        en: {
          EMPTY_HANDED: "Afterparty stays on tab", BRIDGE_BURNER: "Lost your lunch seat", YES_MAN: "Same bill next month",
          SURVIVOR: "Fund stays, bill lingers", MASTER_NEGOTIATOR: "Split by attendance",
        },
      },
    },
    copy: {
      vi: {
        title: "Quỹ team bao luôn tăng hai",
        subtitle: "Bạn không đi. Tên bạn vẫn có mặt trong cột chia tiền.",
        npcName: "Anh Đức",
        introNarration: "Anh Đức mở bảng quỹ đội trong giờ trưa. Ai vắng bữa nhậu vẫn có tên nhận bill.",
        lootBookRef: "Hồ sơ quỹ đội",
        lootTitle: "Tách bill theo người đi",
        lootBullets: [
          "Hỏi quỹ chi cho khoản nào trước khi chuyển tiền.",
          "Chia riêng khoản tự nguyện theo người tham gia.",
          "Nhắc cả nhóm chốt mức chi trước lúc đặt bàn.",
        ],
        copyTemplate: "Em góp phần quỹ chung như đã chốt. Mình tách khoản tăng hai cho các bạn có mặt nhé. Lần tới mình báo mức góp trước lúc đặt bàn để ai cũng dễ quyết.",
        copyEmailTemplate: "Mình đã gửi phần quỹ chung theo mức thống nhất. Nhờ Đức tách chi phí tăng hai và chia cho người tham gia. Đề nghị nhóm chốt mức đóng trước lúc đặt bàn lần sau.",
      },
      en: {
        title: "The team fund pays for round two",
        subtitle: "You skipped the night out. Somehow you made the bill.",
        npcName: "Duc, team social lead",
        introNarration: "Duc opens the team fund spreadsheet at lunch. Everyone who stayed home is on the bill.",
        lootBookRef: "Team fund file",
        lootTitle: "Split by who was there",
        lootBullets: [
          "Ask what the fund covers before sending money.",
          "Split optional costs among the people who joined.",
          "Agree on the amount before booking next time.",
        ],
        copyTemplate: "I’ll pay the regular team contribution. Can we split the afterparty among the people who went? Let’s share the amount before we book next time.",
        copyEmailTemplate: "I sent my agreed team fund contribution. Duc, please split the afterparty bill among the people who attended. Before our next booking, let’s agree on what the fund covers.",
      },
    },
    rounds: [
      {
        meta: { vi: "Bàn ăn trưa · 12:10", en: "Lunch table · 12:10" },
        reactions: {
          initial: reaction("smug", ["Quỹ tháng này thêm hai trăm. Anh chia đều cho dễ, ai cũng là người một nhà.", "Chia theo người có mặt thì phần mình gấp đôi."], ["The fund’s up 200 this month. I split it evenly. We’re all family here.", "If I split it by who went, my share doubles."]),
        },
        cards: {
          hard: card([-9, -34, 23], ["Đòi xem hóa đơn", "Em không đi mà vẫn phải trả? Anh gửi hóa đơn lên nhóm giúp em."], ["Ask for the receipt", "I didn’t go and I’m on the bill? Please post the receipt in the chat."]),
          soft: card([11, 25, -5], ["Góp phần đã chốt", "Em gửi phần quỹ cũ trước nhé. Khoản mới anh nói thêm giúp em với."], ["Pay the usual share", "I’ll send the usual amount now. Can you tell me what the extra covers?"]),
          tactical: card([9, 13, 12], ["Hỏi quỹ chi gì", "Hai trăm thêm là khoản cả nhóm đã chốt hay tiền riêng tối qua anh?"], ["Check what it covers", "Did the team agree to the extra 200, or is that from last night?"]),
        },
      },
      {
        meta: { vi: "Nhóm ăn trưa · 12:12", en: "Lunch chat · 12:12" },
        reactions: {
          hard: reaction("angry", ["Hóa đơn anh gửi rồi. Đừng soi từng chai trước mặt mọi người.", "Cái dòng phí phòng karaoke chữ to quá."], ["I posted the receipt. Do we have to go through every bottle in front of everyone?", "The karaoke room fee is in very large print."]),
          soft: reaction("shocked", ["Anh gửi nhầm ảnh quỹ à? À, đó là hóa đơn bàn tăng hai.", "Vừa bấm thu hồi mà ba người đã thả mắt."], ["Did I post the wrong screenshot? Right, that’s the afterparty receipt.", "I deleted it, and three people had already reacted with eyes."]),
          tactical: reaction("suspicious", ["Tiền phòng karaoke thôi. Đi chơi chung ai lại tính sát vậy.", "Nếu tách phòng ra, nhóm không đi có cớ nói theo."], ["It’s just the karaoke room. Who counts every penny on a team night?", "If I split that out, the others who skipped will speak up too."]),
        },
        cards: {
          hard: card([17, -12, 18], ["Tách bàn tăng hai", "Phí phòng ai đi thì chia. Em giữ phần quỹ chung như đã chốt."], ["Split the afterparty", "Split the room among the people who went. I’ll pay the regular contribution."]),
          soft: card([6, 18, -27], ["Góp cho êm", "Dạ, em gửi luôn phần tăng hai. Mọi người cứ chia như anh lập."], ["Pay to keep it easy", "I’ll pay the extra. Everyone can use your split this time."]),
          tactical: card([13, -14, 3], ["Đưa ra hỏi nhóm", "Mình hỏi cả nhóm xem đưa phí phòng karaoke vào quỹ có hợp không nhé?"], ["Ask the whole team", "Can we ask everyone if the fund should cover the karaoke room?"]),
        },
      },
      {
        meta: { vi: "Nhóm ăn trưa · 12:16", en: "Lunch chat · 12:16" },
        reactions: {
          hard: reaction("impressed", ["Ba bạn khác cũng xin tách. Vậy tháng sau mình thu thế nào?", "Có người mở miệng rồi, danh sách ‘đồng thuận’ rụng hết."], ["Three others want it split too. How should we handle next month?", "One person spoke up and suddenly my unanimous list isn’t unanimous."]),
          soft: reaction("smug", ["Anh ghi em đồng ý cách chia. Lần sau anh khỏi nhắn hỏi nữa nhé.", "Một lần trả, tháng sau copy nguyên cột."], ["I’ll mark you down as happy with the split. Same arrangement next time?", "One payment and I can copy the whole column next month."]),
          tactical: reaction("suspicious", ["Mọi người nhất trí tách rồi. Giờ ai nhắn luật mới cho nhóm đây?", "Cứ để em ấy nhắn. Mình xin làm người nhận tiền thôi."], ["Everyone’s agreed to split it. Who’s posting the new rule?", "They can write the message. I’ll just collect the money."]),
        },
        cards: {
          hard: card([-20, -26, 18], ["Rút hẳn khỏi quỹ", "Từ tháng sau anh bỏ tên em khỏi bảng quỹ nhé."], ["Leave the fund", "Take my name off the team fund next month."]),
          soft: card([-24, 10, -26], ["Cứ chia như cũ", "Thôi anh cứ chia đều. Có gì em chuyển sau cho tiện."], ["Keep the old split", "Just split it evenly. I’ll send you the money later."]),
          tactical: card([12, 8, 14], ["Báo giá trước", "Lần sau anh gửi giá trước lúc đặt bàn. Ai đăng ký thì vào danh sách chia nhé."], ["Post the price first", "Next time, post the price before booking. Split it among the people who sign up."]),
        },
      },
    ],
  },
  {
    scenario: { slug: "rubber-stamp", code: "#08", category: "traxanh", npcType: "traxanh", survivalRatePct: 18 },
    expansion: {
      format: "plot-twist", topic: "compliance", perk: "paper-trail",
      twist: {
        focus: "boundary", style: "tactical",
        text: { vi: "Log hiện một lần từ chối. Kho vẫn chưa chốt số.", en: "The log shows a prior rejection. The warehouse count is still pending." },
      },
      stampTitles: {
        vi: {
          EMPTY_HANDED: "Xe về, phiếu treo", BRIDGE_BURNER: "Tình bạn treo theo", YES_MAN: "Tên bạn trên phiếu",
          SURVIVOR: "Phiếu tạm yên", MASTER_NEGOTIATOR: "Đủ đâu duyệt đó",
        },
        en: {
          EMPTY_HANDED: "Truck gone, form stuck", BRIDGE_BURNER: "Friendship on hold", YES_MAN: "Your name on the form",
          SURVIVOR: "Receipt still pending", MASTER_NEGOTIATOR: "Approved what arrived",
        },
      },
    },
    copy: {
      vi: {
        title: "Ký hộ, có gì chị chịu",
        subtitle: "Bạn thân nhờ duyệt nhận hàng. Kho chưa chốt số thùng.",
        npcName: "Chị Thảo",
        introNarration: "Chị Thảo dúi hồ sơ giao hàng vào tay bạn. Câu ‘chị chịu trách nhiệm’ nằm ngoài tờ giấy.",
        lootBookRef: "Hồ sơ nghiệm thu",
        lootTitle: "Xác minh trước khi ký",
        lootBullets: [
          "Ghi việc mình đã tận mắt kiểm tra.",
          "Giữ trạng thái chờ cho phần chưa xác minh.",
          "Giao xác nhận cho người thật sự kiểm hàng.",
        ],
        copyTemplate: "Em đã nhận hồ sơ. Phiếu đang chờ kiểm đếm, nên em chưa ký xác nhận đủ hàng. Nhờ kho phản hồi số lượng trước 15h để bên em chốt phần đã kiểm.",
        copyEmailTemplate: "Em xác nhận đã nhận hồ sơ giao hàng. Số lượng vẫn đang chờ kho đối chiếu. Nhờ người kiểm hàng xác nhận số thực nhận trước 15h. Phần đã kiểm sẽ được duyệt sau khi có xác nhận.",
      },
      en: {
        title: "Just sign it. I’ll take the blame.",
        subtitle: "A friend wants you to approve a shipment before the count is final.",
        npcName: "Thao, your colleague",
        introNarration: "Thao hands you a delivery form. Her promise to take the blame isn’t on it.",
        lootBookRef: "Receiving record",
        lootTitle: "Verify before signing",
        lootBullets: [
          "Record what you checked yourself.",
          "Leave unverified items pending.",
          "Ask the person who counted the shipment to sign off.",
        ],
        copyTemplate: "I have the paperwork. The count is still pending, so I haven’t approved receipt. Can the warehouse send the count by 3 so we can approve what’s been checked?",
        copyEmailTemplate: "I received the delivery paperwork. The warehouse count is pending. Please have whoever counted the shipment confirm the quantities by 3 p.m. We can approve the verified items after that.",
      },
    },
    rounds: [
      {
        meta: { vi: "Bàn duyệt phiếu · 14:20", en: "Receiving desk · 2:20 PM" },
        reactions: {
          initial: reaction("smug", ["Ký giúp chị cái phiếu nhận đủ hàng. Có gì chị chịu. Xe người ta còn đợi.", "Xe đi từ sáng. Chỉ còn hệ thống đang chặn thanh toán."], ["Sign the goods in for me. I’ll take the blame. The driver is still waiting.", "The truck left this morning. It’s the payment system that’s waiting."]),
        },
        cards: {
          hard: card([12, -13, 24], ["Gác bút xuống", "Em chưa thấy hàng thì chưa ký đủ. Chị đưa em tên người đứng kho."], ["Put the pen down", "I’ll sign when I’ve seen the goods. Who was on the warehouse floor?"]),
          soft: card([18, 12, -29], ["Ký giúp một lần", "Dạ, em ký cho xe đi. Chị nhắc kho đếm lại giúp em sau nhé."], ["Sign this once", "I’ll sign so the driver can leave. Can you have the warehouse count it later?"]),
          tactical: card([15, 2, 11], ["Tách hai việc", "Em xác nhận đã nhận hồ sơ trước. Chị gửi em phiếu kiểm đếm để chốt số nhé."], ["Split the approvals", "I can acknowledge the paperwork. Send me the count sheet for the goods."]),
        },
      },
      {
        meta: { vi: "Lịch sử phiếu · 14:23", en: "Approval history · 2:23 PM" },
        reactions: {
          hard: reaction("angry", ["Bạn kho bấm từ chối nhầm thôi. Em duyệt phiếu mới giúp chị.", "Bạn kho ghi thiếu hai thùng. Phiếu mới giấu được dòng đó."], ["The warehouse rejected it by mistake. Can you approve this new form?", "The warehouse noted two missing boxes. A new form hides that line."]),
          soft: reaction("smug", ["Hệ thống báo từng bị từ chối. Em bấm xác nhận lần nữa là qua.", "Có chữ ký rồi. Thêm một cú bấm là xong công nợ."], ["It says there was a rejection. One more confirmation will clear it.", "I have a signature. One more click releases the payment."]),
          tactical: reaction("shocked", ["Ơ, phiếu cũ còn trong log à? Kho chưa kiểm lại sau lần từ chối.", "Tạo phiếu mới rồi mà dấu cũ vẫn hiện."], ["The old form is still in the log? The warehouse hasn’t checked since the rejection.", "I made a new form and the old rejection still shows."]),
        },
        cards: {
          hard: card([7, -25, 17], ["Khóa cả lô", "Em dừng cả lô. Tới khi đủ biên bản thì chị đừng gửi lại phiếu."], ["Hold the shipment", "I’m putting the whole shipment on hold. Please wait until the paperwork is complete."]),
          soft: card([-6, 15, -27], ["Bỏ qua dòng đỏ", "Dạ, em xác nhận lại. Chỗ thiếu nếu có thì mình xử lý sau."], ["Skip the red line", "I’ll confirm it again. If anything is missing, we can sort it out later."]),
          tactical: card([15, 12, 12], ["Giữ mã phiếu cũ", "Em giữ phiếu cũ ở trạng thái chờ. Kho ghi số thực nhận vào đúng mã đó nhé."], ["Keep the old form", "I’ll leave the original pending. Please log the count under the same reference."]),
        },
      },
      {
        meta: { vi: "Bàn duyệt phiếu · 14:36", en: "Receiving desk · 2:36 PM" },
        reactions: {
          hard: reaction("suspicious", ["Kho nói sơ bộ đủ sáu, thiếu hai. Em có cho sáu thùng đi trước không?", "Giữ hết thì mình trễ công nợ. Có sáu thùng thật thì duyệt sáu."], ["The warehouse has six and is missing two. Can you clear the six?", "A full hold delays payment. Six are real, so we can clear six."]),
          soft: reaction("shocked", ["Nhà cung cấp hỏi số nhận. Kho vừa nhắn thiếu hai thùng rồi.", "Họ gửi ảnh giao tám thùng. Giờ tìm lại chữ ‘chị chịu’ ở đâu?"], ["The supplier wants a count. The warehouse just told me two are missing.", "Their photo shows eight boxes. Where exactly did I say I’d take the blame?"]),
          tactical: reaction("impressed", ["Kho ghi sáu đủ, hai chờ. Chị có thể chốt sáu thùng trước à?", "Có đường đi cho lô hàng mà không cần sửa số."], ["Six confirmed, two pending. Can we get the six approved first?", "We can move the shipment along without changing the count."]),
        },
        cards: {
          hard: card([6, -30, 24], ["Chặn hết tới mai", "Chưa đủ tám thì em giữ hết. Mai đủ người kiểm rồi tính."], ["Hold it until tomorrow", "I’m holding all eight. We can review it when the full team is here tomorrow."]),
          soft: card([9, 24, 1], ["Cho sáu thùng đi", "Dạ, em duyệt sáu thùng kho đã đếm. Hai thùng kia vẫn để chờ nhé chị."], ["Clear the six", "I’ll approve the six the warehouse counted. The other two stay pending."]),
          tactical: card([-33, 12, 19], ["Đợi hai ảnh nữa", "Em đợi ảnh của hai thùng còn thiếu rồi mới duyệt phần kho đã đếm."], ["Wait for two photos", "I’ll wait for photos of the two missing boxes before approving any of the six."]),
        },
      },
    ],
  },
] as const satisfies readonly SeedScenario[];
