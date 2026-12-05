export const learningSources = [
  { title: 'British Council · Bảng âm', url: 'https://learnenglish.britishcouncil.org/apps/learnenglish-sounds-right' },
  { title: 'BBC · Bảng âm tiếng Anh truyền thống', url: 'https://downloads.bbc.co.uk/worldservice/learningenglish/pronunciation/pdf/sounds/sounds_chart.pdf' },
  { title: 'Cambridge · Ký hiệu và ví dụ UK', url: 'https://dictionary.cambridge.org/help/phonetics.html' },
  { title: 'BBC · Phân biệt ship/sheep', url: 'https://downloads.bbc.co.uk/learningenglish/features/the_pronunciation_lounge/pron_lounge_episode_3_transcript_.pdf' },
] as const;

type LessonSupport = {
  airflow: string;
  voicing: string;
  watchFor: string;
  adjustment: string;
  selfCheck: string;
};
type Row = [id: string, watchFor: string, adjustment: string, selfCheck: string];

// Original Vietnamese teaching notes, not copied source text or audio diagnoses.
const vowelRows: Row[] = [
  ['fleece', 'Chỉ kéo dài /ɪ/ mà chưa đổi vị trí lưỡi.', 'Nâng phần trước lưỡi cao hơn /ɪ/, môi hơi bè; giữ âm ổn định, không gồng hàm.', 'Nghe sheep rồi ship. Tập đổi cả chất âm và độ dài, không chỉ kéo dài tiếng.'],
  ['kit', 'Đọc thành /iː/ như trong sheep.', 'Hạ phần trước lưỡi một chút so với /iː/, thả lỏng môi và đọc gọn.', 'Nghe ship rồi sheep; đọc xen kẽ, giữ nguyên /ʃ/ và /p/.'],
  ['foot', 'Đọc thành /uː/ hoặc chu môi quá chặt.', 'Thả lỏng môi và lưỡi hơn /uː/, đọc âm ngắn, không thêm âm cuối.', 'Nghe book; tập giữ nguyên âm gọn trước phụ âm cuối.'],
  ['goose', 'Đọc thành /ʊ/ quá ngắn hoặc lướt thành hai âm tiết.', 'Giữ lưỡi cao và môi tròn vừa; duy trì một nguyên âm. Vị trí lưỡi có thể khác giữa các giọng UK.', 'Nghe food; giữ một luồng tiếng liên tục, không thêm /w/ thành âm tiết mới.'],
  ['dress', 'Khép hàm quá nhiều hoặc lướt thành /eɪ/.', 'Mở hàm vừa, giữ vị trí lưỡi ổn định; không lướt về /ɪ/.', 'Nghe từ mẫu và kiểm tra nguyên âm chỉ có một chất âm.'],
  ['schwa', 'Nhấn mạnh hoặc đọc mọi chữ a thành /ə/.', 'Chỉ dùng /ə/ ở vị trí phù hợp trong phiên âm; thả lỏng miệng và đọc nhẹ.', 'Nghe từ mẫu; tìm dấu trọng âm và để âm tiết có /ə/ nhẹ hơn.'],
  ['nurse', 'Thêm /r/ ở cuối từ theo giọng khác.', 'Giữ nguyên âm ở giữa miệng, môi thả lỏng; mẫu UK không rhotic không có /r/ cuối đứng riêng.', 'Nghe từ mẫu đứng riêng; không ép lưỡi tạo /r/.'],
  ['thought', 'Mở môi quá rộng hoặc đổi thành /ɒ/.', 'Nâng phần sau lưỡi hơn /ɒ/, tròn môi vừa và giữ chất âm ổn định.', 'Nghe mẫu rồi ghi lại; tránh thêm một nguyên âm thứ hai.'],
  ['trap', 'Khép hàm khiến âm gần /e/.', 'Hạ hàm thêm, giữ phần trước lưỡi thấp và môi không tròn.', 'Nghe mẫu, nhìn gương để kiểm tra hàm mở thoải mái.'],
  ['strut', 'Tròn môi như /ɒ/ hoặc đọc thành âm ơ dài.', 'Giữ môi không tròn, hàm mở vừa và lưỡi ở vùng giữa; đọc gọn.', 'Nghe mẫu; kiểm tra môi không chu và không kéo dài quá mức.'],
  ['palm', 'Thêm /r/ cuối từ hoặc tròn môi.', 'Mở hàm, giữ lưỡi thấp về sau và môi không tròn. Không thêm /r/ cuối đứng riêng trong mẫu UK.', 'Nghe mẫu đứng riêng; giữ một nguyên âm dài, không thêm âm tiết.'],
  ['lot', 'Đọc thành /ɑː/ không tròn môi.', 'Giữ lưỡi thấp về sau, hơi tròn môi và đọc ngắn theo mẫu UK.', 'Nghe mẫu UK; kiểm tra môi tròn nhẹ thay vì bè.'],
];
const diphthongRows: Row[] = [
  ['face', 'Giữ nguyên /e/ hoặc tách thành hai âm tiết.', 'Bắt đầu ở /e/, lướt nhẹ về /ɪ/ trong một âm tiết; phần cuối nhẹ hơn.', 'Đọc chậm rồi tự nhiên; chỉ có một nhịp âm tiết.'],
  ['price', 'Đọc nguyên âm đầu quá hẹp hoặc tách /a/ và /ɪ/.', 'Bắt đầu với hàm mở rồi nâng lưỡi dần; giữ luồng tiếng liền.', 'Nghe mẫu; không ngắt hơi giữa hai vị trí lưỡi.'],
  ['choice', 'Bỏ phần tròn môi ban đầu.', 'Bắt đầu tròn môi ở vùng /ɔ/, sau đó thả môi và lướt về /ɪ/.', 'Nhìn gương: môi đổi dần trong cùng một âm tiết.'],
  ['goat', 'Đọc thành một âm ô cố định.', 'Theo mẫu UK truyền thống, bắt đầu gần giữa miệng rồi lướt tới /ʊ/, môi tròn dần.', 'Nghe mẫu; cảm nhận chuyển động nhẹ, không thêm âm tiết.'],
  ['mouth', 'Khép môi quá sớm hoặc tách thành hai tiếng.', 'Bắt đầu với hàm mở, rồi nâng lưỡi và tròn môi dần tới /ʊ/.', 'Giữ luồng tiếng liên tục trong một nhịp.'],
  ['near', 'Thêm /r/ cuối từ đứng riêng.', 'Lướt từ /ɪ/ về giữa miệng; mẫu UK không rhotic không thêm /r/ cuối đứng riêng.', 'Nghe phiên bản mẫu; /r/ nối âm trước nguyên âm là ngữ cảnh khác.'],
  ['square', 'Ép đọc thành hai âm tiết hoặc thêm /r/.', 'Theo mẫu truyền thống, lướt nhẹ về /ə/. Giọng UK hiện đại cũng có cách đọc gần nguyên âm dài.', 'Đối chiếu phiên âm và audio của cùng một mẫu; không xem mọi biến thể UK là sai.'],
  ['cure', 'Ép mọi người nói UK phải có đúng chuyển động /ʊə/.', 'Tập mẫu truyền thống /ʊə/ liền một âm tiết; một số từ và giọng UK dùng /ɔː/ hoặc biến thể khác.', 'Nghe từ mẫu cụ thể. Biến thể giọng cần được xem xét trước khi kết luận lỗi.'],
];
const consonantRows: [string, string, string, string, string, string][] = [
  ['p', 'Chặn hơi bằng môi rồi nhả qua miệng.', 'Vô thanh.', 'Thêm tiếng ơ sau /p/.', 'Khép rồi mở môi, kết thúc gọn. Đầu âm tiết nhấn thường có bật hơi; sau /s/ ít bật hơi hơn.', 'Đọc từ mẫu, giữ nguyên số âm tiết; cuối từ không cần bật hơi mạnh.'],
  ['b', 'Chặn hơi bằng môi rồi nhả qua miệng.', 'Hữu thanh; mức rung thay đổi theo vị trí.', 'Bỏ /b/ cuối hoặc thêm tiếng ơ.', 'Khép môi để tạo điểm chặn, rồi nhả vừa đủ; không thêm nguyên âm.', 'Tập giữa hai nguyên âm để dễ cảm nhận rung; cuối từ có thể rung yếu.'],
  ['t', 'Chặn hơi bằng đầu lưỡi ở lợi trên rồi nhả.', 'Vô thanh.', 'Bỏ /t/ cuối hoặc thêm âm tiết.', 'Đặt lưỡi ở lợi trên và giữ điểm kết thúc gọn. Không cần nhả hơi mạnh ở mọi vị trí.', 'Nghe từ mẫu; không ép mọi giọng UK phải nhả /t/ giống nhau.'],
  ['d', 'Chặn hơi bằng đầu lưỡi ở lợi trên rồi nhả.', 'Hữu thanh; cuối từ có thể rung yếu.', 'Đọc thành /ð/ hoặc bỏ âm cuối.', 'Đầu lưỡi chạm lợi trên để chặn hơi hoàn toàn; không đặt giữa hai răng.', 'Tập chậm trong từ mẫu, không thêm ơ sau phụ âm cuối.'],
  ['k', 'Chặn hơi ở ngạc mềm rồi nhả qua miệng.', 'Vô thanh.', 'Thêm âm ơ hoặc bỏ điểm chặn cuối từ.', 'Nâng phần sau lưỡi chạm ngạc mềm rồi nhả; đầu âm tiết nhấn thường có bật hơi.', 'Giữ số âm tiết như audio mẫu; cuối từ không bắt buộc bật hơi mạnh.'],
  ['g', 'Chặn hơi ở ngạc mềm rồi nhả qua miệng.', 'Hữu thanh; mức rung phụ thuộc ngữ cảnh.', 'Đọc thành /k/ ở mọi vị trí hoặc thêm nguyên âm.', 'Dùng phần sau lưỡi tạo điểm chặn và tập cảm nhận rung giữa hai nguyên âm.', 'Đối chiếu cả nguyên âm trước và phụ âm cuối; không chỉ dựa vào rung cổ.'],
  ['ch', 'Chặn rồi nhả thành hơi xát sau lợi.', 'Vô thanh.', 'Chỉ đọc /ʃ/ mà bỏ phần chặn đầu.', 'Tạo điểm chặn ngắn rồi nhả liền thành tiếng xát; không tách thành hai âm tiết.', 'Nghe phần đầu của từ mẫu, giữ tiếng chặn và tiếng xát liền nhau.'],
  ['j-affricate', 'Chặn rồi nhả thành hơi xát sau lợi.', 'Hữu thanh.', 'Đọc thành /j/ hoặc chỉ /ʒ/.', 'Tạo điểm chặn ngắn ở sau lợi rồi nhả thành tiếng xát có rung.', 'Nghe mẫu, tránh thay bằng âm y hoặc thêm âm tiết.'],
  ['f', 'Hơi liên tục qua khe răng trên và môi dưới.', 'Vô thanh.', 'Khép cả hai môi thành /p/.', 'Chạm nhẹ răng trên lên môi dưới, giữ khe cho hơi thoát liên tục.', 'Có thể giữ /f/ ngắn rồi ghép vào từ, không thêm ơ.'],
  ['v', 'Hơi liên tục qua khe răng trên và môi dưới.', 'Hữu thanh.', 'Chu môi thành /w/ hoặc thổi thành /f/.', 'Giữ răng trên chạm môi dưới và thêm rung nhẹ khi tập giữa các nguyên âm.', 'Đối chiếu vị trí răng/môi; không ép rung mạnh ở cuối từ.'],
  ['th', 'Hơi liên tục qua khe đầu lưỡi và răng.', 'Vô thanh.', 'Đọc thành /t/, /s/ hoặc /f/.', 'Đặt đầu lưỡi nhẹ sát mép răng trên hoặc hơi giữa hai răng, không chặn kín hơi.', 'Thổi nhẹ liên tục; không cắn hoặc thè lưỡi quá xa.'],
  ['dh', 'Hơi liên tục qua khe đầu lưỡi và răng.', 'Hữu thanh.', 'Chặn kín thành /d/ hoặc đổi sang /z/.', 'Chạm nhẹ đầu lưỡi vào vùng răng, giữ khe và thêm rung nhẹ.', 'Tập chậm giữa các nguyên âm; không bật lưỡi như /d/.'],
  ['s', 'Hơi xát qua khe hẹp ở vùng lợi.', 'Vô thanh.', 'Lưỡi lùi quá xa thành /ʃ/.', 'Giữ đầu lưỡi gần vùng lợi, không chạm kín; môi thả lỏng.', 'Nghe tiếng xát mẫu rồi ghép vào từ, không thêm nguyên âm.'],
  ['z', 'Hơi xát qua khe hẹp ở vùng lợi.', 'Hữu thanh.', 'Thổi toàn bộ thành /s/.', 'Giữ vị trí như /s/, thêm rung khi tập trong ngữ cảnh có nguyên âm.', 'Giữ tiếng xát; cuối từ có thể rung yếu hơn đầu hoặc giữa từ.'],
  ['sh', 'Hơi xát ở vùng sau lợi.', 'Vô thanh.', 'Đẩy lưỡi quá trước thành /s/.', 'Lùi phần trước lưỡi nhẹ về sau lợi, môi có thể tròn nhẹ, không chặn kín.', 'Tập tiếng xát ngắn rồi đọc từ mẫu, không thêm ơ.'],
  ['zh', 'Hơi xát ở vùng sau lợi.', 'Hữu thanh.', 'Chặn đầu âm thành /dʒ/ hoặc đọc /ʃ/.', 'Giữ khe cho tiếng xát liên tục, thêm rung nhẹ, không tạo điểm chặn đầu.', 'Nghe âm ở giữa từ mẫu; không tách thành âm tiết mới.'],
  ['m', 'Hơi qua mũi khi hai môi khép.', 'Hữu thanh, âm mũi.', 'Mở môi quá sớm hoặc bỏ âm cuối.', 'Khép môi, giữ rung nhẹ và cho hơi đi qua mũi.', 'Tập /m/ ngắn rồi ghép từ; không thêm nguyên âm cuối.'],
  ['n', 'Hơi qua mũi khi đầu lưỡi chạm lợi.', 'Hữu thanh, âm mũi.', 'Đổi thành /ŋ/ hoặc bỏ phụ âm cuối.', 'Đưa đầu lưỡi chạm lợi trên, giữ đường hơi qua mũi.', 'Tập ngắn và nhận biết đầu lưỡi đang chạm lợi.'],
  ['ng', 'Hơi qua mũi khi phần sau lưỡi nâng lên.', 'Hữu thanh, âm mũi.', 'Thêm /ɡ/ sau /ŋ/ cuối từ như sing.', 'Nâng phần sau lưỡi chạm ngạc mềm và kết thúc âm mũi; không tự thêm tiếng bật /ɡ/.', 'Nghe ring/sing; các từ có /ŋɡ/ trong phiên âm là ngữ cảnh khác.'],
  ['h', 'Hơi nhẹ qua thanh môn vào nguyên âm sau.', 'Thường vô thanh trong mẫu cơ bản.', 'Bỏ /h/ đầu từ hoặc tạo tiếng xát quá mạnh.', 'Thở nhẹ, miệng chuẩn bị sẵn vị trí cho nguyên âm sau; không siết cổ.', 'Nghe đầu từ mẫu, nối hơi nhẹ thẳng vào nguyên âm.'],
  ['l', 'Hơi đi hai bên lưỡi khi đầu lưỡi chạm lợi.', 'Hữu thanh, âm bên.', 'Đọc thành /r/ hoặc thêm nguyên âm sau /l/.', 'Chạm đầu lưỡi vào lợi và giữ đường hơi hai bên. /l/ cuối thường có chất âm tối hơn đầu từ.', 'Giữ tiếp xúc đầu lưỡi; không bắt hai vị trí đầu/cuối có âm sắc giống hệt.'],
  ['r', 'Hơi qua miệng, không chặn kín bằng đầu lưỡi.', 'Hữu thanh, âm tiếp cận.', 'Rung đầu lưỡi hoặc chạm lợi thành /l/.', 'Đưa lưỡi gần vùng sau lợi mà không chạm; /r/ UK thường gần [ɹ], không phải âm rung.', 'Nghe mẫu đầu từ; giọng UK không rhotic thường bỏ /r/ cuối đứng riêng.'],
  ['w', 'Hơi qua miệng khi môi tròn rồi mở dần.', 'Hữu thanh, âm lướt.', 'Chạm răng lên môi thành /v/.', 'Tròn môi, nâng phần sau lưỡi rồi lướt ngay vào nguyên âm; không dùng răng.', 'Nghe đầu từ mẫu; không thêm nguyên âm u thành âm tiết riêng.'],
  ['y', 'Hơi qua miệng khi mặt lưỡi gần ngạc cứng.', 'Hữu thanh, âm lướt.', 'Đọc thành /dʒ/ do nhầm ký hiệu j với chữ j.', 'Nâng mặt lưỡi gần ngạc cứng rồi lướt vào nguyên âm, không chặn hoặc tạo tiếng xát.', 'Nghe yes/you; ký hiệu /j/ là âm lướt gần y.'],
];

export const learningContent: Record<string, LessonSupport> = Object.fromEntries([
  ...[...vowelRows, ...diphthongRows].map(([id, watchFor, adjustment, selfCheck]) => [id, {
    airflow: 'Luồng hơi liên tục qua miệng, không tạo điểm chặn như phụ âm tắc.',
    voicing: 'Nguyên âm thường có rung dây thanh.', watchFor, adjustment, selfCheck,
  }]),
  ...consonantRows.map(([id, airflow, voicing, watchFor, adjustment, selfCheck]) => [id, {
    airflow, voicing, watchFor, adjustment, selfCheck,
  }]),
]);

export function practiceSteps(sound: { id: string; symbol: string } | undefined): string[] {
  if (!sound || !learningContent[sound.id]) return [];
  return [
    'Nghe mẫu, chú ý âm mục tiêu trong từ.',
    `Làm theo hướng dẫn /${sound.symbol}/ rồi đọc từng từ ví dụ chậm và tự nhiên.`,
    'Ghi âm một từ, nghe lại và đối chiếu với mẫu; không cần bắt chước âm sắc người đọc.',
  ];
}

export const shipSheepLesson = {
  words: ['ship', 'sheep'] as const,
  explanation: 'Hai từ cùng /ʃ/ và /p/, khác nguyên âm /ɪ/ và /iː/. Cần đổi chất âm cùng độ dài tương đối; không chỉ kéo dài hoặc rút ngắn cùng một âm.',
  disclaimer: 'Gợi ý tự luyện, không phải lỗi đã được xác nhận từ bản ghi. Model hiện chưa đủ bằng chứng để kết luận đúng/sai.',
};
