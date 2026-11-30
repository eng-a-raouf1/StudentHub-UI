/* =========================================================
   StudentHub Realistic Egyptian University Dataset
   Aligned with ERD: users, profiles, posts, comments,
   groups, group_members, friendships, verifications,
   reports, conversations, messages
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.MockData = function createInitialData() {
  return {
    currentUser: {
      user_id: 101,
      initials: { ar: "أع", en: "AA" },
      full_name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
      faculty: {
        ar: "كلية الهندسة - جامعة القاهرة • الفرقة الثالثة",
        en: "Faculty of Engineering - Cairo University • Junior Year"
      },
      email: "ahmed.alaa@eng.cu.edu.eg",
      bio: {
        ar: "طالب هندسة حاسبات، مهتم بتطوير الويب والذكاء الاصطناعي وتبادل الملخصات.",
        en: "Computer Engineering student passionate about web engineering, AI, and open study notes."
      },
      birth_date: "2004-05-14",
      academic_id: "202304189",
      role: "student", // student | admin
      verification_status: "approved", // pending | rejected | approved
      rejection_reason: "",
      uploadedIdPreviewUrl: "",
      profile_picture: "",
      cover_picture: "",
      avatarColor: "#2e4e63",
      preferences: {
        notifyComments: true,
        notifyReactions: true,
        notifyMessages: true,
        notifyOfficial: true,
        privacyProfileScope: "campus", // campus | friends
        privacyShowOnline: true,
        privacyAllowMessages: true,
        privacyShowPostStats: true
      }
    },

    authorStatsPrivacy: {
      101: true,
      102: true,
      103: true,
      104: true,
      1: true
    },

    authAccounts: [
      {
        user_id: 101,
        email: "ahmed.alaa@eng.cu.edu.eg",
        passwordHash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
        role: "student",
        verification_status: "approved",
        full_name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
        initials: { ar: "أع", en: "AA" },
        faculty: {
          ar: "كلية الهندسة - جامعة القاهرة • الفرقة الثالثة",
          en: "Faculty of Engineering - Cairo University • Junior Year"
        },
        avatarColor: "#2e4e63",
        bio: {
          ar: "طالب هندسة حاسبات، مهتم بتطوير الويب والذكاء الاصطناعي وتبادل الملخصات.",
          en: "Computer Engineering student passionate about web engineering, AI, and open study notes."
        },
        birth_date: "2004-05-14"
      },
      {
        user_id: 102,
        email: "mariam.tarek@cis.asu.edu.eg",
        passwordHash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
        role: "student",
        verification_status: "approved",
        full_name: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
        initials: { ar: "مط", en: "MT" },
        faculty: {
          ar: "حاسبات ومعلومات - عين شمس • الفرقة الرابعة",
          en: "FCIS - Ain Shams University • Senior"
        },
        avatarColor: "#2e4e63",
        bio: {
          ar: "مهتمة بهياكل البيانات والخوارزميات ومساعدة طلاب الكلية في ملخصات الميدتيرم.",
          en: "Passionate about Data Structures, Algorithms, and helping classmates ace midterms."
        },
        birth_date: "2003-09-21"
      },
      {
        user_id: 301,
        email: "ziad.tarek@cis.asu.edu.eg",
        passwordHash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
        role: "student",
        verification_status: "pending",
        full_name: { ar: "زياد طارق المنصوري", en: "Ziad Tarek El-Mansoury" },
        initials: { ar: "زط", en: "ZT" },
        faculty: {
          ar: "جامعة عين شمس • كلية الحاسبات",
          en: "Ain Shams Univ • Faculty of CS"
        },
        avatarColor: "#0e7490"
      },
      {
        user_id: 304,
        email: "layla.hassan@eng.cu.edu.eg",
        passwordHash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
        role: "student",
        verification_status: "rejected",
        rejection_reason: "الصورة المرفوعة غير واضحة عند منطقة الرقم الأكاديمي والسنة الدراسية 2026/2027.",
        full_name: { ar: "ليلى حسن عبد الرحمن", en: "Layla Hassan Abdelrahman" },
        initials: { ar: "لح", en: "LH" },
        faculty: {
          ar: "كلية الهندسة - جامعة القاهرة • الفرقة الثانية",
          en: "Cairo Engineering • Sophomore"
        },
        avatarColor: "#be123c"
      },
      {
        user_id: 1,
        email: "admin@cu.edu.eg",
        passwordHash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
        role: "admin",
        verification_status: "approved",
        full_name: { ar: "إدارة شؤون الطلاب", en: "Student Affairs Admin" },
        initials: { ar: "إد", en: "AD" },
        faculty: {
          ar: "الإدارة المركزية • StudentHub",
          en: "Central Administration • StudentHub"
        },
        avatarColor: "#b91c1c"
      }
    ],

    courses: [
      {
        course_id: 1,
        code: "CS301",
        name: { ar: "هياكل البيانات والخوارزميات", en: "Data Structures & Algorithms" },
        faculty: { ar: "هندسة الحاسبات • الفرقة الثالثة", en: "Computer Engineering • Junior" },
        instructor: { ar: "د. شريف عبد المنعم", en: "Dr. Sherif Abdelmoneim" },
        credits: 3,
        semester: { ar: "الفصل الأول 2026", en: "Fall 2026" },
        group_id: 1,
        enrolled: true,
        syllabus: [
          {
            week: 1,
            topic: { ar: "التعقيد الزمني والفضائي (Big-O)", en: "Time & Space Complexity (Big-O)" }
          },
          {
            week: 2,
            topic: { ar: "القوائم المترابطة والمكدسات والطوابير", en: "Linked Lists, Stacks & Queues" }
          },
          {
            week: 3,
            topic: { ar: "الأشجار الثنائية وأشجار البحث (BST/AVL)", en: "Binary Trees & Balanced BST/AVL" }
          },
          {
            week: 4,
            topic: {
              ar: "خوارزميات الرسوم البيانية (BFS / DFS / Dijkstra)",
              en: "Graph Algorithms (BFS / DFS / Dijkstra)"
            }
          }
        ],
        resources: [
          { id: 11, title: "CS301_Trees_Graphs_Summary.pdf", size: "2.1 MB" },
          { id: 12, title: "Midterm_Practice_Sheet_2026.pdf", size: "1.4 MB" }
        ]
      },
      {
        course_id: 2,
        code: "CS310",
        name: { ar: "نظم إدارة قواعد البيانات", en: "Database Management Systems" },
        faculty: { ar: "حاسبات ومعلومات • الفرقة الثالثة", en: "Computer Science • Junior" },
        instructor: { ar: "د. نادية كمال", en: "Dr. Nadia Kamal" },
        credits: 3,
        semester: { ar: "الفصل الأول 2026", en: "Fall 2026" },
        group_id: 2,
        enrolled: true,
        syllabus: [
          { week: 1, topic: { ar: "تصميم ER والمخططات العلائقية", en: "ER Modeling & Relational Schemas" } },
          { week: 2, topic: { ar: "لغة SQL المتقدمة والفهارس (Indexing)", en: "Advanced SQL & Indexing" } },
          {
            week: 3,
            topic: { ar: "التطبيع (1NF - BCNF) والمعاملات", en: "Normalization (1NF–BCNF) & Transactions" }
          }
        ],
        resources: [
          { id: 21, title: "SQL_Joins_Cheatsheet_AR.pdf", size: "980 KB" },
          { id: 22, title: "Normalization_Solved_Examples.pdf", size: "1.7 MB" }
        ]
      },
      {
        course_id: 3,
        code: "EE204",
        name: { ar: "الدوائر الإلكترونية والمنطق الرقمي", en: "Electronic Circuits & Digital Logic" },
        faculty: { ar: "كلية الهندسة • الفرقة الثانية", en: "Engineering • Sophomore" },
        instructor: { ar: "د. طارق محمود", en: "Dr. Tarek Mahmoud" },
        credits: 4,
        semester: { ar: "الفصل الأول 2026", en: "Fall 2026" },
        group_id: 3,
        enrolled: false,
        syllabus: [
          { week: 1, topic: { ar: "بوابات المنطق وخرائط كارنوف", en: "Logic Gates & Karnaugh Maps" } },
          {
            week: 2,
            topic: { ar: "الدوائر التتابعية والـ Flip-Flops", en: "Sequential Circuits & Flip-Flops" }
          },
          { week: 3, topic: { ar: "مكبرات العمليات (Op-Amps)", en: "Operational Amplifiers (Op-Amps)" } }
        ],
        resources: [{ id: 31, title: "KMap_Simplification_Guide.pdf", size: "1.1 MB" }]
      }
    ],

    exams: [
      {
        exam_id: 1,
        courseCode: "CS301",
        courseName: { ar: "هياكل البيانات والخوارزميات", en: "Data Structures & Algorithms" },
        faculty: { ar: "هندسة الحاسبات • الفرقة الثالثة", en: "Computer Engineering • Junior" },
        date: "2026-12-12",
        time: "09:30 AM",
        hall: { ar: "مدرج 4 - مبنى الحاسبات", en: "Hall 4 - CS Building" },
        type: "midterm",
        user_id: 102
      },
      {
        exam_id: 2,
        courseCode: "CS310",
        courseName: { ar: "نظم إدارة قواعد البيانات", en: "Database Management Systems" },
        faculty: { ar: "حاسبات ومعلومات • الفرقة الثالثة", en: "Computer Science • Junior" },
        date: "2026-12-16",
        time: "11:00 AM",
        hall: { ar: "قاعة 201 - المبنى الرئيسي", en: "Room 201 - Main Hall" },
        type: "quiz",
        user_id: 103
      },
      {
        exam_id: 3,
        courseCode: "EE204",
        courseName: { ar: "الدوائر الإلكترونية والمنطق الرقمي", en: "Electronic Circuits & Digital Logic" },
        faculty: { ar: "كلية الهندسة • الفرقة الثانية", en: "Engineering • Sophomore" },
        date: "2027-01-05",
        time: "10:00 AM",
        hall: { ar: "المدرج الكبير - كلية الهندسة", en: "Grand Auditorium - Engineering" },
        type: "final",
        user_id: 101
      }
    ],

    groups: [
      {
        group_id: 1,
        category: "department", // faculty | year | department
        name: { ar: "قسم هندسة الحاسبات - جامعة القاهرة", en: "Computer Engineering Dept - Cairo Univ" },
        description: {
          ar: "الجروب الرسمي لطلاب قسم الحاسبات لمناقشة المواد ومشاريع التخرج والمعامل.",
          en: "Official Computer Engineering department hub for courses, labs, and graduation projects."
        },
        type: { ar: "القسم", en: "Department" },
        membersCount: 412,
        joined: true,
        isModerator: true,
        icon: "bi-cpu-fill",
        pdfs: [
          {
            id: 1,
            title: "Lec05_FreeRTOS_Tasks_Sync.pdf",
            size: "1.8 MB",
            uploader: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
            date: "2026-11-24"
          },
          {
            id: 2,
            title: "OS_Deadlocks_Summary_2026.pdf",
            size: "3.1 MB",
            uploader: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
            date: "2026-11-20"
          }
        ],
        members: [
          {
            user_id: 101,
            name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
            initials: { ar: "أع", en: "AA" },
            avatarColor: "#0d9488",
            faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
            role: "moderator"
          },
          {
            user_id: 103,
            name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
            initials: { ar: "عه", en: "OH" },
            avatarColor: "#7c3aed",
            faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
            role: "member"
          },
          {
            user_id: 105,
            name: { ar: "نور الدين مصطفى", en: "Nour El-Din Mostafa" },
            initials: { ar: "نم", en: "NM" },
            avatarColor: "#0369a1",
            faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
            role: "member"
          }
        ]
      },
      {
        group_id: 2,
        category: "year",
        name: { ar: "الفرقة الثالثة - تجميع ملخصات الخوارزميات", en: "Junior Year - Algorithms & DSA Notes" },
        description: {
          ar: "تجميع محاضرات وشيتات مادة هياكل البيانات والخوارزميات لطلاب الفرقة الثالثة.",
          en: "Shared lecture notes and problem-set solutions for Data Structures & Algorithms."
        },
        type: { ar: "الفرقة الدراسية", en: "Academic Year" },
        membersCount: 865,
        joined: true,
        isModerator: false,
        icon: "bi-diagram-3-fill",
        pdfs: [
          {
            id: 3,
            title: "DSA_Trees_Midterm_Summary_2026.pdf",
            size: "2.4 MB",
            uploader: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
            date: "2026-11-27"
          },
          {
            id: 4,
            title: "Sheet4_Dynamic_Programming_Solved.pdf",
            size: "1.5 MB",
            uploader: { ar: "يوسف خالد", en: "Youssef Khaled" },
            date: "2026-11-22"
          }
        ],
        members: [
          {
            user_id: 102,
            name: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
            initials: { ar: "مط", en: "MT" },
            avatarColor: "#2e4e63",
            faculty: { ar: "حاسبات عين شمس", en: "Ain Shams FCIS" },
            role: "moderator"
          },
          {
            user_id: 101,
            name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
            initials: { ar: "أع", en: "AA" },
            avatarColor: "#0d9488",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            role: "member"
          }
        ]
      },
      {
        group_id: 3,
        category: "faculty",
        name: {
          ar: "كلية الهندسة - نادي الذكاء الاصطناعي ومشاريع التخرج",
          en: "Faculty of Engineering - AI & Grad Projects"
        },
        description: {
          ar: "مجتمع طلاب الكلية لتكوين فرق مشاريع التخرج وورش الذكاء الاصطناعي.",
          en: "Faculty-wide community for forming graduation project teams and AI workshops."
        },
        type: { ar: "الكلية", en: "Faculty" },
        membersCount: 590,
        joined: true,
        isModerator: false,
        icon: "bi-robot",
        pdfs: [
          {
            id: 5,
            title: "GradProject_Proposal_Template_CUFE.pdf",
            size: "890 KB",
            uploader: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
            date: "2026-11-18"
          }
        ],
        members: [
          {
            user_id: 101,
            name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
            initials: { ar: "أع", en: "AA" },
            avatarColor: "#0d9488",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            role: "member"
          },
          {
            user_id: 104,
            name: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
            initials: { ar: "سم", en: "SM" },
            avatarColor: "#db2777",
            faculty: { ar: "تجارة الإسكندرية", en: "Alexandria Commerce" },
            role: "member"
          }
        ]
      },
      {
        group_id: 4,
        category: "faculty",
        name: {
          ar: "كلية الهندسة - تبادل الكتب والمراجع الدراسية",
          en: "Faculty of Engineering - Textbook Exchange"
        },
        description: {
          ar: "مبادرة طلابية لتبادل الكتب والمذكرات والأدوات الهندسية مجاناً داخل الكلية.",
          en: "Student initiative for exchanging engineering textbooks, notes, and drafting tools."
        },
        type: { ar: "الكلية", en: "Faculty" },
        membersCount: 530,
        joined: false,
        isModerator: false,
        icon: "bi-book-half",
        pdfs: [],
        members: [
          {
            user_id: 103,
            name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
            initials: { ar: "عه", en: "OH" },
            avatarColor: "#7c3aed",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            role: "moderator"
          }
        ]
      }
    ],

    posts: [
      {
        post_id: 1001,
        user_id: 102,
        author: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
        initials: { ar: "مط", en: "MT" },
        avatarColor: "#2e4e63",
        faculty: {
          ar: "حاسبات ومعلومات - عين شمس • الفرقة الرابعة",
          en: "FCIS - Ain Shams University • Senior"
        },
        verified: true,
        post_type: "summary",
        visibility: "group",
        group_id: 2,
        createdAt: { ar: "منذ 25 دقيقة", en: "25 mins ago" },
        content: {
          ar: "رفعت لكم ملخص شامل لمحاضرات الأشجار المتوازنة (AVL & Red-Black Trees) مع حل مسائل شيت 4 خطوة بخطوة قبل امتحان الميدتيرم. بالتوفيق للجميع! 📚✨",
          en: "Uploaded a comprehensive summary for Balanced Trees (AVL & Red-Black Trees) along with step-by-step solutions for Sheet 4 ahead of midterms. Good luck everyone! 📚✨"
        },
        attachment: {
          name: "DSA_Trees_Midterm_Summary_2026.pdf",
          size: "2.4 MB"
        },
        likesCount: 48,
        myReaction: "like",
        reactionCounts: { like: 26, love: 12, haha: 2, insightful: 6, clap: 2 },
        sharesCount: 9,
        savesCount: 18,
        likedByMe: true,
        savedByMe: true,
        comments: [
          {
            comment_id: 501,
            user_id: 203,
            author: { ar: "يوسف خالد الشريف", en: "Youssef Khaled El-Sherif" },
            initials: { ar: "يخ", en: "YK" },
            avatarColor: "#4338ca",
            createdAt: { ar: "منذ 15 دقيقة", en: "15m ago" },
            content: {
              ar: "تسلم إيدك يا مريم، شرح حالات الـ Double Rotation واضح جداً وفرق معايا!",
              en: "Thanks a lot Mariam! The Double Rotation cases explanation is super clear!"
            }
          },
          {
            comment_id: 502,
            user_id: 101,
            author: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
            initials: { ar: "أع", en: "AA" },
            avatarColor: "#0d9488",
            createdAt: { ar: "منذ 8 دقائق", en: "8m ago" },
            content: {
              ar: "مجهود ممتاز، هل الشيت الخامس داخل معانا في الميدتيرم ولا لحد الرابع بس؟",
              en: "Awesome work! Is Sheet 5 included in the midterm or only up to Sheet 4?"
            }
          }
        ]
      },
      {
        post_id: 1002,
        user_id: 1,
        author: { ar: "عمادة شؤون الطلاب - جامعة القاهرة", en: "Student Affairs - Cairo University" },
        initials: { ar: "إد", en: "AD" },
        avatarColor: "#b91c1c",
        faculty: { ar: "إعلان إداري رسمي موثق", en: "Verified Official Administration" },
        verified: true,
        isOfficial: true,
        post_type: "announcement",
        visibility: "public",
        group_id: null,
        createdAt: { ar: "منذ ساعتين", en: "2 hours ago" },
        content: {
          ar: "تنويه هام: تم اعتماد جداول امتحانات منتصف الفصل الدراسي (Midterm) لجميع الفرق. يرجى التأكد من إحضار الكارنيه الجامعي الساري قبل دخول اللجان، ولن يُسمح بالدخول بدونه.",
          en: "Important Notice: Midterm exam schedules for all academic years are now finalized. Please make sure to bring your valid University ID card before entering exam halls."
        },
        attachment: null,
        likesCount: 134,
        myReaction: null,
        reactionCounts: { like: 74, love: 28, insightful: 20, clap: 12 },
        sharesCount: 41,
        savesCount: 63,
        likedByMe: false,
        savedByMe: false,
        comments: []
      },
      {
        post_id: 1003,
        user_id: 103,
        author: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
        initials: { ar: "عه", en: "OH" },
        avatarColor: "#7c3aed",
        faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Engineering • Junior" },
        verified: true,
        post_type: "question",
        visibility: "public",
        group_id: 1,
        createdAt: { ar: "منذ 4 ساعات", en: "4 hours ago" },
        content: {
          ar: "يا شباب حد جرب يشتغل على ESP32 في مشروع مادة الـ Embedded Systems باستخدام FreeRTOS؟ عندي مشكلة في تزامن الـ Tasks مع قراءة الحساسات، لو حد عنده مثال كويس يا ريت يشاركنا.",
          en: "Hey everyone, has anyone worked with ESP32 using FreeRTOS for the Embedded Systems project? I'm running into task synchronization issues with sensor polling—would appreciate any clean example!"
        },
        attachment: null,
        likesCount: 19,
        myReaction: null,
        reactionCounts: { like: 9, haha: 3, insightful: 5, fire: 2 },
        sharesCount: 4,
        savesCount: 7,
        likedByMe: false,
        savedByMe: false,
        comments: [
          {
            comment_id: 503,
            user_id: 105,
            author: { ar: "نور الدين مصطفى", en: "Nour El-Din Mostafa" },
            initials: { ar: "نم", en: "NM" },
            avatarColor: "#0369a1",
            createdAt: { ar: "منذ 3 ساعات", en: "3h ago" },
            content: {
              ar: "استخدم xQueueSend بدل الـ global variables عشان تتجنب الـ race condition، هبعتلك الريبو على الشات.",
              en: "Use xQueueSend instead of global variables to avoid race conditions—I'll send you our repo in chat."
            }
          }
        ]
      },
      {
        post_id: 1004,
        user_id: 101,
        author: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
        initials: { ar: "أع", en: "AA" },
        avatarColor: "#0d9488",
        faculty: {
          ar: "كلية الهندسة - جامعة القاهرة • الفرقة الثالثة",
          en: "Faculty of Engineering - Cairo University • Junior Year"
        },
        verified: true,
        post_type: "academic",
        visibility: "public",
        group_id: 3,
        createdAt: { ar: "أمس", en: "Yesterday" },
        content: {
          ar: "نبحث عن زميل رابع مهتم بالـ Machine Learning أو Backend (Node.js / FastAPI) للانضمام لفريق مشروع التخرج حول منصة ذكية لإدارة الجداول الجامعية. المهتم يكتب تعليقاً أو يراسلني!",
          en: "Looking for a 4th teammate interested in Machine Learning or Backend (Node.js / FastAPI) to join our graduation project team building a smart university timetable assistant. Drop a comment or DM me!"
        },
        attachment: null,
        likesCount: 31,
        myReaction: "like",
        reactionCounts: { like: 15, love: 8, fire: 5, clap: 3 },
        sharesCount: 11,
        savesCount: 14,
        likedByMe: true,
        savedByMe: false,
        comments: []
      },
      {
        post_id: 1005,
        user_id: 104,
        author: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
        initials: { ar: "سم", en: "SM" },
        avatarColor: "#db2777",
        faculty: {
          ar: "كلية التجارة - جامعة الإسكندرية • الفرقة الثانية",
          en: "Faculty of Commerce - Alexandria Univ • Sophomore"
        },
        verified: true,
        post_type: "social",
        visibility: "public",
        group_id: null,
        createdAt: { ar: "منذ يومين", en: "2 days ago" },
        content: {
          ar: "يوم الخميس القادم الساعة 12 ظهراً في القاعة الكبرى: ورشة عمل مجانية عن كتابة السيرة الذاتية (CV) والتحضير لمقابلات التدريب الصيفي في الشركات التكنولوجية والمالية. التسجيل متاح لجميع الطلاب!",
          en: "Next Thursday at 12:00 PM in the Main Auditorium: Free workshop on CV writing and preparing for summer internship interviews at tech & finance companies. Open to all students!"
        },
        attachment: null,
        likesCount: 64,
        myReaction: null,
        reactionCounts: { like: 30, love: 18, haha: 6, fire: 6, clap: 4 },
        sharesCount: 15,
        savesCount: 22,
        likedByMe: false,
        savedByMe: false,
        comments: []
      },
      {
        post_id: 1006,
        user_id: 203,
        author: { ar: "يوسف خالد الشريف", en: "Youssef Khaled El-Sherif" },
        initials: { ar: "يخ", en: "YK" },
        avatarColor: "#4338ca",
        faculty: {
          ar: "حاسبات ومعلومات - عين شمس • الفرقة الثالثة",
          en: "FCIS - Ain Shams University • Junior"
        },
        verified: true,
        post_type: "summary",
        visibility: "public",
        group_id: 2,
        createdAt: { ar: "منذ 3 أيام", en: "3 days ago" },
        content: {
          ar: "جمّعت بنك أسئلة لمادة Database Design (Normalization 1NF - BCNF + ERD Scenarios) مع الإجابات النموذجية لمراجعة الميدتيرم.",
          en: "Compiled a complete Database Design question bank (Normalization 1NF–BCNF + ERD Scenarios) with model answers for midterm prep."
        },
        attachment: null,
        likesCount: 27,
        myReaction: null,
        reactionCounts: { like: 14, love: 6, insightful: 7 },
        sharesCount: 6,
        savesCount: 15,
        likedByMe: false,
        savedByMe: false,
        comments: []
      }
    ],

    officialAnnouncements: [
      {
        id: 1,
        title: { ar: "فتح باب التقديم لمنح التفوق العلمي", en: "Merit Scholarship Applications Open" },
        dept: { ar: "رعاية الشباب المركزية", en: "Central Student Welfare" },
        date: { ar: "27 نوفمبر 2026", en: "Nov 27, 2026" },
        body: {
          ar: "يستمر التقديم إلكترونياً حتى يوم 10 ديسمبر للطلاب الحاصلين على تقدير امتياز.",
          en: "Online applications remain open until Dec 10 for students with Excellent GPA."
        }
      },
      {
        id: 2,
        title: { ar: "تحديث مواعيد المكتبة المركزية", en: "Central Library Extended Hours" },
        dept: { ar: "إدارة المكتبات الجامعية", en: "University Libraries Dept." },
        date: { ar: "25 نوفمبر 2026", en: "Nov 25, 2026" },
        body: {
          ar: "تم مد ساعات العمل بالمكتبة حتى الساعة 8 مساءً طوال فترة الميدتيرم.",
          en: "Library hours are extended until 8:00 PM throughout the midterm exam period."
        }
      }
    ],

    friendRequests: [
      {
        user_id: 201,
        name: { ar: "كريم أشرف سليمان", en: "Karim Ashraf Soliman" },
        initials: { ar: "كأ", en: "KA" },
        avatarColor: "#0284c7",
        faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
        mutual: 6
      },
      {
        user_id: 202,
        name: { ar: "ندى محمد فؤاد", en: "Nada Mohamed Fouad" },
        initials: { ar: "نم", en: "NF" },
        avatarColor: "#9333ea",
        faculty: { ar: "حاسبات حلوان • الفرقة الثالثة", en: "CS Helwan • Junior" },
        mutual: 3
      }
    ],

    friends: [
      {
        user_id: 102,
        name: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
        initials: { ar: "مط", en: "MT" },
        avatarColor: "#2e4e63",
        faculty: { ar: "حاسبات عين شمس", en: "Ain Shams FCIS" },
        online: true
      },
      {
        user_id: 103,
        name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
        initials: { ar: "عه", en: "OH" },
        avatarColor: "#7c3aed",
        faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
        online: true
      },
      {
        user_id: 104,
        name: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
        initials: { ar: "سم", en: "SM" },
        avatarColor: "#db2777",
        faculty: { ar: "تجارة الإسكندرية", en: "Alexandria Commerce" },
        online: true
      },
      {
        user_id: 105,
        name: { ar: "نور الدين مصطفى", en: "Nour El-Din Mostafa" },
        initials: { ar: "نم", en: "NM" },
        avatarColor: "#0369a1",
        faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
        online: false
      }
    ],

    sentFriendRequests: [],

    studentDirectory: [
      {
        user_id: 101,
        full_name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
        initials: { ar: "أع", en: "AA" },
        avatarColor: "#2e4e63",
        faculty: {
          ar: "كلية الهندسة - جامعة القاهرة • الفرقة الثالثة",
          en: "Faculty of Engineering - Cairo University • Junior Year"
        },
        bio: {
          ar: "طالب هندسة حاسبات، مهتم بتطوير الويب والذكاء الاصطناعي وتبادل الملخصات.",
          en: "Computer Engineering student passionate about web engineering, AI, and open study notes."
        },
        birth_date: "2004-05-14",
        online: true
      },
      {
        user_id: 102,
        full_name: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
        initials: { ar: "مط", en: "MT" },
        avatarColor: "#2e4e63",
        faculty: {
          ar: "حاسبات ومعلومات - عين شمس • الفرقة الرابعة",
          en: "FCIS - Ain Shams University • Senior"
        },
        bio: {
          ar: "مهتمة بهياكل البيانات والخوارزميات ومساعدة طلاب الكلية في ملخصات الميدتيرم.",
          en: "Passionate about Data Structures, Algorithms, and helping classmates ace midterms."
        },
        birth_date: "2003-09-21",
        online: true
      },
      {
        user_id: 103,
        full_name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
        initials: { ar: "عه", en: "OH" },
        avatarColor: "#7c3aed",
        faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Engineering • Junior" },
        bio: {
          ar: "مهندس نظم مدمجة وروبوتات، عضو فريق التخرج للأنظمة الذكية وـ FreeRTOS.",
          en: "Embedded Systems & Robotics enthusiast working on ESP32 and FreeRTOS telemetry."
        },
        birth_date: "2004-02-11",
        online: true
      },
      {
        user_id: 104,
        full_name: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
        initials: { ar: "سم", en: "SM" },
        avatarColor: "#db2777",
        faculty: {
          ar: "كلية التجارة - جامعة الإسكندرية • الفرقة الثانية",
          en: "Faculty of Commerce - Alexandria Univ • Sophomore"
        },
        bio: {
          ar: "منسقة أنشطة طلابية وورش كتابة السيرة الذاتية وتأهيل سوق العمل.",
          en: "Campus career workshops coordinator & Finance student at Alexandria University."
        },
        birth_date: "2005-07-19",
        online: true
      },
      {
        user_id: 105,
        full_name: { ar: "نور الدين مصطفى", en: "Nour El-Din Mostafa" },
        initials: { ar: "نم", en: "NM" },
        avatarColor: "#0369a1",
        faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Engineering • Junior" },
        bio: {
          ar: "مطور برمجيات نظم وـ Linux & C++، مهتم ببناء أدوات المصادر المفتوحة للطلاب.",
          en: "Systems & C++ developer building open-source academic tooling for engineering students."
        },
        birth_date: "2004-11-03",
        online: false
      },
      {
        user_id: 201,
        full_name: { ar: "كريم أشرف سليمان", en: "Karim Ashraf Soliman" },
        initials: { ar: "كأ", en: "KA" },
        avatarColor: "#0284c7",
        faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
        bio: {
          ar: "شغوف بتطوير تطبيقات الموبايل وهندسة الشبكات.",
          en: "Focused on mobile engineering & computer networks at Cairo University."
        },
        birth_date: "2004-08-25",
        online: true
      },
      {
        user_id: 202,
        full_name: { ar: "ندى محمد فؤاد", en: "Nada Mohamed Fouad" },
        initials: { ar: "نف", en: "NF" },
        avatarColor: "#9333ea",
        faculty: { ar: "حاسبات حلوان • الفرقة الثالثة", en: "CS Helwan • Junior" },
        bio: {
          ar: "مصممة UI/UX ومهتمة بتحليل البيانات وتجربة المستخدم.",
          en: "UI/UX designer & data analytics student at Helwan CS."
        },
        birth_date: "2004-01-30",
        online: false
      },
      {
        user_id: 203,
        full_name: { ar: "يوسف خالد الشريف", en: "Youssef Khaled El-Sherif" },
        initials: { ar: "يخ", en: "YK" },
        avatarColor: "#4338ca",
        faculty: {
          ar: "حاسبات ومعلومات - عين شمس • الفرقة الثالثة",
          en: "FCIS - Ain Shams University • Junior"
        },
        bio: {
          ar: "باحث في هندسة البرمجيات وقواعد البيانات، أشارك ملخصات الـ DBMS والخوارزميات.",
          en: "Software Engineering & Database Systems student sharing DBMS & Algorithms prep banks."
        },
        birth_date: "2004-03-18",
        online: true
      },
      {
        user_id: 204,
        full_name: { ar: "هاجر طارق نبيل", en: "Hagar Tarek Nabil" },
        initials: { ar: "هط", en: "HN" },
        avatarColor: "#0f766e",
        faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
        bio: {
          ar: "مهتمة بتعلم الآلة ومعالجة اللغات الطبيعية العربية.",
          en: "Interested in Machine Learning and Arabic NLP research."
        },
        birth_date: "2004-06-09",
        online: true
      },
      {
        user_id: 205,
        full_name: { ar: "زياد عماد الدسوقي", en: "Ziad Emad El-Desouky" },
        initials: { ar: "زع", en: "ZD" },
        avatarColor: "#b45309",
        faculty: { ar: "حاسبات القاهرة • الفرقة الرابعة", en: "FCAI - Cairo Univ • Senior" },
        bio: {
          ar: "مطور Backend وـ Distributed Systems، مشارك في مسابقات البرمجة ICPC.",
          en: "Backend & Distributed Systems engineer and ICPC competitive programmer."
        },
        birth_date: "2003-12-04",
        online: false
      },
      {
        user_id: 206,
        full_name: { ar: "رنا محمود عادل", en: "Rana Mahmoud Adel" },
        initials: { ar: "رم", en: "RA" },
        avatarColor: "#be185d",
        faculty: { ar: "تجارة الإسكندرية • الفرقة الثانية", en: "Alexandria Commerce • Sophomore" },
        bio: {
          ar: "طالبة نظم معلومات الأعمال وعضو في فريق تنظيم مؤتمرات الطلاب.",
          en: "BIS student and campus conference organizer at Alexandria University."
        },
        birth_date: "2005-04-22",
        online: true
      },
      {
        user_id: 207,
        full_name: { ar: "مصطفى سامي إبراهيم", en: "Mostafa Samy Ibrahim" },
        initials: { ar: "مس", en: "MS" },
        avatarColor: "#1d4ed8",
        faculty: { ar: "هندسة عين شمس • الفرقة الثالثة", en: "Ain Shams Eng • Junior" },
        bio: {
          ar: "مهتم بالتحكم الآلي والأنظمة الذكية والطاقة المتجددة.",
          en: "Control systems, smart automation & renewable energy engineering student."
        },
        birth_date: "2004-10-12",
        online: false
      }
    ],

    friendshipsGraph: {
      101: [102, 103, 104, 105],
      102: [101, 103, 104, 203, 204],
      103: [101, 102, 105, 205],
      104: [101, 102, 206],
      105: [101, 103, 203, 207],
      201: [102, 204],
      202: [104, 206],
      203: [102, 105, 204, 205],
      204: [102, 201, 203],
      205: [103, 203, 207],
      206: [104, 202],
      207: [105, 205]
    },

    conversations: {
      102: [
        {
          sender: "peer",
          text: {
            ar: "أهلاً يا أحمد! شفت سؤالك على البوست، الشيت الخامس مش داخل في الميدتيرم.",
            en: "Hi Ahmed! Saw your comment—Sheet 5 is not included in the midterm."
          },
          attachment: null,
          is_read: true,
          time: "09:14"
        },
        {
          sender: "me",
          text: {
            ar: "ممتاز جداً، شكراً ليكِ يا مريم على الملخص الرائع! ده ملف التعديلات بتاعة شيت 3 كمان.",
            en: "Great news, thanks Mariam for the awesome summary! Here is my Sheet 3 revision file too."
          },
          attachment: { name: "Sheet3_Notes_Ahmed.pdf", size: "1.1 MB" },
          is_read: true,
          time: "09:16"
        }
      ],
      103: [
        {
          sender: "peer",
          text: {
            ar: "هندسة، هتكون في المعمل إمتى النهارده عشان نجرب بوردة الـ ESP32؟",
            en: "Hey, when will you be at the lab today so we can test the ESP32 board?"
          },
          attachment: null,
          is_read: true,
          time: "08:50"
        },
        {
          sender: "me",
          text: {
            ar: "هكون هناك الساعة 11 ونص بإذن الله.",
            en: "I'll be there around 11:30 AM!"
          },
          attachment: null,
          is_read: false,
          time: "09:05"
        }
      ],
      104: [
        {
          sender: "peer",
          text: {
            ar: "لو تعرف حد مهتم بورشة الـ CV ابعتله لينك التسجيل.",
            en: "If you know anyone interested in the CV workshop, share the registration link!"
          },
          attachment: null,
          is_read: false,
          time: { ar: "أمس", en: "Yesterday" }
        },
        {
          sender: "peer",
          text: null,
          attachment: { name: "رسالة صوتية", size: "0:06", type: "voice" },
          is_read: false,
          time: "10:12"
        }
      ]
    },

    notifications: [
      {
        id: 1,
        type: "comment",
        unread: true,
        time: { ar: "منذ 10 دقائق", en: "10m ago" },
        text: {
          ar: "علّقت مريم طارق على سؤالك في مجموعة هياكل البيانات.",
          en: "Mariam Tarek replied to your question in Data Structures Notes."
        }
      },
      {
        id: 2,
        type: "like",
        unread: true,
        time: { ar: "منذ 40 دقيقة", en: "40m ago" },
        text: {
          ar: "أعجب عمر هشام و 30 طالباً بمنشورك حول مشروع التخرج.",
          en: "Omar Hesham and 30 others liked your graduation project post."
        }
      },
      {
        id: 3,
        type: "official",
        unread: true,
        time: { ar: "منذ ساعتين", en: "2h ago" },
        text: {
          ar: "إعلان رسمي جديد من عمادة شؤون الطلاب بخصوص جدول الميدتيرم.",
          en: "New official announcement from Student Affairs regarding midterms."
        }
      }
    ],

    stories: [
      {
        story_id: 1,
        user_id: 102,
        author: { ar: "مريم طارق", en: "Mariam Tarek" },
        initials: { ar: "مط", en: "MT" },
        avatarColor: "#2e4e63",
        createdAt: { ar: "منذ 20 دقيقة", en: "20m ago" },
        mediaUrl: "",
        mediaType: "text",
        bg: "linear-gradient(135deg,#233c4d,#3d6884)",
        caption: {
          ar: "خلصت ملخص الـ AVL Trees أخيراً! بالتوفيق لكل دفعة تالتة في الميدتيرم 📚✨",
          en: "Finally finished the AVL Trees summary! Good luck juniors on midterms 📚✨"
        },
        allowRepost: true,
        repostedFrom: null,
        viewsCount: 28,
        reactions: { "👍": 4, "❤️": 3, "🔥": 2 },
        myReaction: null,
        viewers: [
          {
            user_id: 101,
            name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
            initials: { ar: "أع", en: "AA" },
            avatarColor: "#2e4e63",
            faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
            viewedAt: { ar: "منذ 15 دقيقة", en: "15m ago" },
            reaction: "👍"
          },
          {
            user_id: 103,
            name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
            initials: { ar: "عه", en: "OH" },
            avatarColor: "#7c3aed",
            faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
            viewedAt: { ar: "منذ 12 دقيقة", en: "12m ago" },
            reaction: "🔥"
          },
          {
            user_id: 104,
            name: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
            initials: { ar: "سم", en: "SM" },
            avatarColor: "#db2777",
            faculty: { ar: "تجارة الإسكندرية", en: "Alexandria Commerce" },
            viewedAt: { ar: "منذ 8 دقائق", en: "8m ago" },
            reaction: "❤️"
          },
          {
            user_id: 203,
            name: { ar: "يوسف خالد الشريف", en: "Youssef Khaled El-Sherif" },
            initials: { ar: "يخ", en: "YK" },
            avatarColor: "#4338ca",
            faculty: { ar: "حاسبات عين شمس", en: "Ain Shams FCIS" },
            viewedAt: { ar: "منذ 4 دقائق", en: "4m ago" },
            reaction: "❤️"
          }
        ],
        comments: [
          {
            id: 1,
            author: { ar: "يوسف خالد", en: "Youssef Khaled" },
            text: { ar: "تسلم إيدك يا مريم، ملخص ممتاز 👏", en: "Awesome summary Mariam 👏" },
            time: { ar: "منذ 10 دقائق", en: "10m ago" }
          },
          {
            id: 102,
            author: { ar: "سارة محمود", en: "Sara Mahmoud" },
            text: {
              ar: "فعلاً شرح الـ Red-Black Trees سهل جداً هنا! ✨",
              en: "Red-Black Trees explanation here is super clear! ✨"
            },
            time: { ar: "منذ 6 دقائق", en: "6m ago" }
          },
          {
            id: 103,
            author: { ar: "عمر هشام", en: "Omar Hesham" },
            text: { ar: "هل في حلول إضافية لشيت 5؟ 📚", en: "Are there extra solutions for Sheet 5? 📚" },
            time: { ar: "منذ دقيقتين", en: "2m ago" }
          }
        ],
        viewed: false
      },
      {
        story_id: 5,
        user_id: 102,
        author: { ar: "مريم طارق", en: "Mariam Tarek" },
        initials: { ar: "مط", en: "MT" },
        avatarColor: "#2e4e63",
        createdAt: { ar: "منذ 12 دقيقة", en: "12m ago" },
        mediaUrl: "",
        mediaType: "text",
        bg: "linear-gradient(135deg,#1e3a4c,#b7791f)",
        caption: {
          ar: "الحالة الثانية: مراجعة سريعة لخوارزميات الـ Graph Traversal قبل الكويز غداً 🧠💡",
          en: "Story 2: Quick review on Graph Traversal algorithms before tomorrow's quiz 🧠💡"
        },
        allowRepost: true,
        repostedFrom: null,
        viewsCount: 21,
        reactions: { "💡": 4, "❤️": 2 },
        myReaction: null,
        viewers: [
          {
            user_id: 105,
            name: { ar: "نور الدين مصطفى", en: "Nour El-Din Mostafa" },
            initials: { ar: "نم", en: "NM" },
            avatarColor: "#0369a1",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            viewedAt: { ar: "منذ 6 دقائق", en: "6m ago" },
            reaction: "💡"
          },
          {
            user_id: 204,
            name: { ar: "هاجر طارق نبيل", en: "Hagar Tarek Nabil" },
            initials: { ar: "هط", en: "HN" },
            avatarColor: "#0f766e",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            viewedAt: { ar: "منذ 3 دقائق", en: "3m ago" },
            reaction: "❤️"
          }
        ],
        comments: [
          {
            id: 104,
            author: { ar: "نور الدين", en: "Nour El-Din" },
            text: {
              ar: "أهم نقطة هي الفرق بين BFS و DFS 🔥",
              en: "Key takeaway is BFS vs DFS complexity 🔥"
            },
            time: { ar: "منذ 5 دقائق", en: "5m ago" }
          }
        ],
        viewed: false
      },
      {
        story_id: 2,
        user_id: 103,
        author: { ar: "عمر هشام", en: "Omar Hesham" },
        initials: { ar: "عه", en: "OH" },
        avatarColor: "#7c3aed",
        createdAt: { ar: "منذ ساعة", en: "1h ago" },
        mediaUrl: "",
        mediaType: "text",
        bg: "linear-gradient(135deg,#7c3aed,#db2777)",
        caption: {
          ar: "تجربة معمل الـ Embedded Systems النهارده بالـ ESP32 شغالة 100% ⚡🔧",
          en: "Today's Embedded Systems lab demo with ESP32 is working 100% ⚡🔧"
        },
        allowRepost: false,
        repostedFrom: null,
        viewsCount: 19,
        reactions: { "🔥": 5, "💡": 2 },
        myReaction: null,
        comments: [],
        viewed: false
      },
      {
        story_id: 3,
        user_id: 104,
        author: { ar: "سارة محمود", en: "Sara Mahmoud" },
        initials: { ar: "سم", en: "SM" },
        avatarColor: "#db2777",
        createdAt: { ar: "منذ 3 ساعات", en: "3h ago" },
        mediaUrl: "",
        mediaType: "text",
        bg: "linear-gradient(135deg,#2e4e63,#d49b2b)",
        caption: {
          ar: "قهوة الصباح في المكتبة المركزية قبل محاضرة الساعة 10 ☕📖",
          en: "Morning coffee at the Central Library before the 10 AM lecture ☕📖"
        },
        allowRepost: true,
        repostedFrom: null,
        viewsCount: 37,
        reactions: { "❤️": 6 },
        myReaction: null,
        comments: [],
        viewed: true
      },
      {
        story_id: 4,
        user_id: 101,
        author: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
        initials: { ar: "أع", en: "AA" },
        avatarColor: "#2e4e63",
        createdAt: { ar: "منذ 4 ساعات", en: "4h ago" },
        mediaUrl: "",
        mediaType: "text",
        bg: "linear-gradient(135deg,#1f3646,#d49b2b)",
        caption: {
          ar: "تجهيز برزنتيشن مشروع التخرج قبل مناقشة السيمنار غداً 🎓💻",
          en: "Polishing our graduation project slides before tomorrow's seminar 🎓💻"
        },
        allowRepost: true,
        repostedFrom: null,
        viewsCount: 42,
        reactions: { "👍": 4, "❤️": 5, "🔥": 3 },
        myReaction: null,
        viewers: [
          {
            user_id: 102,
            name: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
            initials: { ar: "مط", en: "MT" },
            avatarColor: "#2e4e63",
            faculty: { ar: "حاسبات عين شمس • الفرقة الرابعة", en: "Ain Shams FCIS • Senior" },
            viewedAt: { ar: "منذ ساعتين", en: "2h ago" },
            reaction: "❤️"
          },
          {
            user_id: 103,
            name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
            initials: { ar: "عه", en: "OH" },
            avatarColor: "#7c3aed",
            faculty: { ar: "هندسة القاهرة • الفرقة الثالثة", en: "Cairo Eng • Junior" },
            viewedAt: { ar: "منذ ساعة", en: "1h ago" },
            reaction: "🔥"
          },
          {
            user_id: 104,
            name: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
            initials: { ar: "سم", en: "SM" },
            avatarColor: "#db2777",
            faculty: { ar: "تجارة الإسكندرية", en: "Alexandria Commerce" },
            viewedAt: { ar: "منذ 45 دقيقة", en: "45m ago" },
            reaction: "👍"
          },
          {
            user_id: 203,
            name: { ar: "يوسف خالد الشريف", en: "Youssef Khaled El-Sherif" },
            initials: { ar: "يخ", en: "YK" },
            avatarColor: "#4338ca",
            faculty: { ar: "حاسبات عين شمس", en: "Ain Shams FCIS" },
            viewedAt: { ar: "منذ 30 دقيقة", en: "30m ago" },
            reaction: "❤️"
          },
          {
            user_id: 105,
            name: { ar: "نور الدين مصطفى", en: "Nour El-Din Mostafa" },
            initials: { ar: "نم", en: "NM" },
            avatarColor: "#0369a1",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            viewedAt: { ar: "منذ 18 دقيقة", en: "18m ago" },
            reaction: null
          }
        ],
        comments: [
          {
            id: 2,
            author: { ar: "مريم طارق", en: "Mariam Tarek" },
            text: { ar: "موفقين إن شاء الله يا أحمد! 🌟", en: "Best of luck Ahmed! 🌟" },
            time: { ar: "منذ ساعة", en: "1h ago" }
          },
          {
            id: 3,
            author: { ar: "يوسف خالد", en: "Youssef Khaled" },
            text: { ar: "عرض احترافي ومرتب جداً 👏", en: "Super clean and well-structured slides 👏" },
            time: { ar: "منذ 35 دقيقة", en: "35m ago" }
          }
        ],
        viewed: true
      },
      {
        story_id: 6,
        user_id: 101,
        author: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
        initials: { ar: "أع", en: "AA" },
        avatarColor: "#2e4e63",
        createdAt: { ar: "منذ ساعتين", en: "2h ago" },
        mediaUrl: "",
        mediaType: "text",
        bg: "linear-gradient(135deg,#2e4e63,#c98e1e)",
        caption: {
          ar: "تحديث فريق التخرج: انتهينا من تجربة واجهة StudentHub الجديدة 🚀✨",
          en: "Grad project update: just wrapped up testing the new StudentHub UI 🚀✨"
        },
        allowRepost: true,
        repostedFrom: null,
        viewsCount: 31,
        reactions: { "🔥": 6, "👏": 4 },
        myReaction: null,
        viewers: [
          {
            user_id: 102,
            name: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
            initials: { ar: "مط", en: "MT" },
            avatarColor: "#2e4e63",
            faculty: { ar: "حاسبات عين شمس", en: "Ain Shams FCIS" },
            viewedAt: { ar: "منذ ساعة", en: "1h ago" },
            reaction: "🔥"
          },
          {
            user_id: 103,
            name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
            initials: { ar: "عه", en: "OH" },
            avatarColor: "#7c3aed",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            viewedAt: { ar: "منذ 50 دقيقة", en: "50m ago" },
            reaction: "👏"
          },
          {
            user_id: 204,
            name: { ar: "هاجر طارق نبيل", en: "Hagar Tarek Nabil" },
            initials: { ar: "هط", en: "HN" },
            avatarColor: "#0f766e",
            faculty: { ar: "هندسة القاهرة", en: "Cairo Eng" },
            viewedAt: { ar: "منذ 25 دقيقة", en: "25m ago" },
            reaction: "🔥"
          }
        ],
        comments: [],
        viewed: true
      }
    ],

    verificationsQueue: [
      {
        verification_id: 901,
        user_id: 301,
        studentName: { ar: "زياد طارق المنصوري", en: "Ziad Tarek El-Mansoury" },
        email: "ziad.tarek@cis.asu.edu.eg",
        university: { ar: "جامعة عين شمس • كلية الحاسبات", en: "Ain Shams Univ • Faculty of CS" },
        academic_id: "202401192",
        submittedAt: "2026-11-27 08:45",
        status: "pending",
        rejectionReason: ""
      },
      {
        verification_id: 902,
        user_id: 302,
        studentName: { ar: "منة الله سامي", en: "Menna Allah Samy" },
        email: "menna.samy@pharma.cu.edu.eg",
        university: { ar: "جامعة القاهرة • كلية الصيدلة", en: "Cairo Univ • Faculty of Pharmacy" },
        academic_id: "202307741",
        submittedAt: "2026-11-27 07:30",
        status: "pending",
        rejectionReason: ""
      },
      {
        verification_id: 903,
        user_id: 303,
        studentName: { ar: "مصطفى كامل رجب", en: "Mostafa Kamel Ragab" },
        email: "mostafa.k@eng.alexu.edu.eg",
        university: { ar: "جامعة الإسكندرية • كلية الهندسة", en: "Alexandria Univ • Engineering" },
        academic_id: "202205510",
        submittedAt: "2026-11-26 21:10",
        status: "approved",
        rejectionReason: ""
      },
      {
        verification_id: 904,
        user_id: 304,
        studentName: { ar: "ليلى حسن عبد الرحمن", en: "Layla Hassan Abdelrahman" },
        email: "layla.hassan@eng.cu.edu.eg",
        university: {
          ar: "كلية الهندسة - جامعة القاهرة • الفرقة الثانية",
          en: "Cairo Engineering • Sophomore"
        },
        academic_id: "202409812",
        submittedAt: "2026-11-26 16:20",
        status: "rejected",
        rejectionReason: "الصورة المرفوعة غير واضحة عند منطقة الرقم الأكاديمي والسنة الدراسية 2026/2027."
      }
    ],

    reportsQueue: [
      {
        report_id: 701,
        post_id: 1005,
        postAuthorId: 104,
        postAuthorName: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
        reporterName: { ar: "يوسف خالد", en: "Youssef Khaled" },
        postPreview: {
          ar: "يوم الخميس القادم الساعة 12 ظهراً في القاعة الكبرى: ورشة عمل مجانية...",
          en: "Next Thursday at 12:00 PM in the Main Auditorium: Free workshop..."
        },
        reason: "spam",
        details: {
          ar: "الرجاء التأكد من أن الورشة معتمدة من رعاية الشباب.",
          en: "Please verify this workshop is officially approved by Student Welfare."
        },
        status: "pending",
        createdAt: "2026-11-27 09:05"
      }
    ],

    managedUsers: [
      {
        user_id: 101,
        name: { ar: "أحمد علاء الدين", en: "Ahmed Alaa El-Din" },
        email: "ahmed.alaa@eng.cu.edu.eg",
        role: "mod",
        status: "active"
      },
      {
        user_id: 102,
        name: { ar: "مريم طارق حسن", en: "Mariam Tarek Hassan" },
        email: "mariam.tarek@cis.asu.edu.eg",
        role: "student",
        status: "active"
      },
      {
        user_id: 103,
        name: { ar: "عمر هشام عبد الله", en: "Omar Hesham Abdallah" },
        email: "omar.hesham@eng.cu.edu.eg",
        role: "student",
        status: "active"
      },
      {
        user_id: 104,
        name: { ar: "سارة محمود إبراهيم", en: "Sara Mahmoud Ibrahim" },
        email: "sara.mahmoud@comm.alexu.edu.eg",
        role: "student",
        status: "active"
      }
    ]
  };
};
