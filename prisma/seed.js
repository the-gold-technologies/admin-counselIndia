const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

// 1. Seed Site Settings
async function seedSettings(prismaInstance) {
  const p = prismaInstance || prisma;
  const policiesPath = path.join(__dirname, "site-policies.json");
  let policies = {};
  if (fs.existsSync(policiesPath)) {
    try {
      policies = JSON.parse(fs.readFileSync(policiesPath, "utf8"));
    } catch (e) {
      console.warn("Could not load site-policies.json:", e);
    }
  }

  const settingsData = {
    id: "default",
    title: "Counselindia",
    footer: "Counselindia",
    referWallet: "100",
    logo: "https://res.cloudinary.com/dpa93copz/image/upload/v1791876754/counselindia/brand/counselindia-dark-logo.png",
    lightLogo:
      "https://res.cloudinary.com/dpa93copz/image/upload/v1791876753/counselindia/brand/counselindia-light-logo.png",
    favicon:
      "https://res.cloudinary.com/dpa93copz/image/upload/v1791873100/counselindia/brand/favicon.png",
    adminEmail: null,
    companyName: "counselindiaAdmin",
    websiteLink: "counselindia",
    address: "counselindia",
    supportEmail: "wecare@counselindiaservices.in",
    helplineNumber: "8031320449",
    whatsNumber: "8031320449",
    emergencyNumber: "9999999999",
    facebookLink: "https://www.facebook.com/profile.php?id=counselindia",
    linkedinLink: "https://www.linkedin.com/company/counselindia",
    twitterLink: "https://twitter.com/counselindia",
    youtubeLink: "https://www.youtube.com/channel/UCPVfFDbCGjHN9DRtkPYkTaQ",
    pinterestLink: "https://in.pinterest.com/counselindia",
    googlePlayAppLink:
      "https://play.google.com/store/apps/details?id=com.tagmango.internationalpsychologyassociationipa",
    iosAppLink: "https://apps.apple.com/us/app/ipa-universe/id6749293681",
    contactUsMobile: "+91-8031320449",
    contactUsMail: "admissions@counselindiaservices.in",
    contactUsHotline: "+91-8031320449",
    contactUsHeadOffice: "12A20, 13th Floor , Sector-96, Noida, Uttar Pradesh, 201301",
    contactUsBranchOffice:
      "1. Evolve Work Studio , 3rd floor , Raj Pinnacle \r\n (Behind Teieradiology Solution) ,  \r\nDoddanekundi Industrial Area,  \r\nBangalore  Karnataka - 560048   \r\n2. Yesssworks Andheri\r\nwww.yesssworks.com\r\n3rd Floor, Ackruti Softech Park, \r\nShree Krishna Nagar, Marol Midc Industry Estate, \r\nAndheri East, Mumbai, Maharashtra 400093",
    contactUsHoursOperation:
      "Monday - Friday: 09:00 - 20:00\r\n<br>\r\nSunday & Saturday: 10:30 - 22:00",
    aboutUs: "<p>about us</p>",
    ourVision: "<p>1</p>",
    privacy: policies.privacy || "<p>Privacy</p>",
    termsCondition: policies.termsCondition || "<p>Terms Condition</p>",
    howCanSignup: "<h2>Signup</h2>",
    refundPolicy: policies.refundPolicy || "",
    academicPolicy: policies.academicPolicy || "",
    contactUsContent: "<p>&nbsp;</p>\r\n\r\n<p>Contact Us</p>",
    footerTitle:
      "Counsel India is the only practical e-learning platform for psychology and counselling programs in I",
    footerCompanyName: "COUNSELINDIA SERVICES PRIVATE LIMITED",
    footerAddress: "12A20, 13th Floor, E-Square , Sector 96, Noida, Uttar Pradesh 201301",
    gstNumber: "09AAICC6447N1Z0",
    footerSupportEmail: "wecare@counselindiaservices.in",
    footerWhatsappNumber: "8031320449",
    footerHelplineNumber: "8031320449",
    footerTwitterLink: "https://twitter.com/counselindia1?lang=en",
    footerFbLink: "https://www.facebook.com/counselindia/",
    instaLink: "https://www.instagram.com/counsel_india_",
    footerYoutubeLink: "https://www.youtube.com/channel/UCWnALe3hLVdGJzVOuEgGoYg",
    footerLinkedinLink: "https://www.linkedin.com/company/28905636/admin/",
  };

  const record = await p.siteSetting.upsert({
    where: { id: "default" },
    update: settingsData,
    create: settingsData,
  });

  console.log("✓ SiteSetting seeded successfully (id: default)");
  return record;
}

// 2. Seed Courses (from courses-complete-data.json)
async function seedCourses(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 2/6 Seeding Courses ---");

  const jsonPath = path.join(__dirname, "courses-complete-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No courses-complete-data.json found, skipping.");
    return;
  }
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Loading ${data.length} courses with full media and submodules...`);

  await p.course.deleteMany({});

  for (let i = 0; i < data.length; i++) {
    const c = data[i];
    const slug =
      c.slug && c.slug.trim()
        ? c.slug.trim()
        : c.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") +
          "-" +
          c.liveId;
    const priceVal = parseFloat(c.totalDiscountFee || c.totalProgramFee || 0) || 0;
    const ratingVal = parseFloat(c.rating) || 5.0;
    const posVal = parseInt(c.position) || i + 1;

    await p.course.create({
      data: {
        sNo: c.sNo || i + 1,
        liveId: String(c.liveId),
        name: c.name,
        slug: slug,
        coverImage: c.coverImage || null,
        backgroundImage: c.backgroundImage || null,
        coverImageApp: c.coverImageApp || null,
        backgroundImageApp: c.backgroundImageApp || null,
        brochure: c.brochure || null,
        scSchemePdf: c.scSchemePdf || null,
        duration: c.duration || null,
        listDuration: c.listDuration || null,
        enrolmentSeats: c.enrolment || null,
        lessons: c.lessons || null,
        description: c.subdescription || c.name,
        subdescription: c.subdescription || null,
        aboutUs: c.aboutUs || null,
        mepscAbout: c.mepscAbout || null,
        universityAdvantage: c.universityAdvantage || null,
        howWillBenefit: c.howWillBenefit || null,
        ojt: c.ojt || null,
        mentorshipGuide: c.mentorshipGuide || null,
        dreamJob: c.dreamJob || null,
        whoCanJoin: c.whoCanJoin || null,
        headings: c.headings || [],
        cheadings: c.cheadings || [],
        rating: ratingVal,
        price: priceVal,
        totalProgramFee: c.totalProgramFee || null,
        totalDiscountFee: c.totalDiscountFee || null,
        totalDiscountPercent: c.totalDiscountPercent || null,
        oneTimeFee: c.oneTimeFee || null,
        oneTimeDiscountFee: c.oneTimeDiscountFee || null,
        oneTimeDiscountPercent: c.oneTimeDiscountPercent || null,
        startRange: c.startRange || null,
        endRange: c.endRange || null,
        paymentLink: c.paymentLink || null,
        nextBatchDate: c.nextBatchDate || null,
        position: posVal,
        category: c.category || "Diploma Programs",
        mainCategory: c.mainCategory || "CI Programs",
        status: c.status || "Active",
        isActive: c.status === "Active",
        addedOn: c.addedOn || null,
        overviewCount: c.overviewCount || 0,
        learnCount: c.learnCount || 0,
        credentialCount: c.credentialCount || 0,
        curriculumCount: c.curriculumCount || 0,
        overviewData: c.overviewData || c.overviewItems || [],
        learnData: c.learnData || c.learnItems || [],
        credentialData: c.credentialData || c.credentialItems || [],
        curriculumData: c.curriculumData || c.curriculumItems || [],
        scholarship: c.scholarship || undefined,
        faculty: c.faculty || undefined,
        referEarn: c.referEarn || undefined,
        reviews: c.reviews || undefined,
        faqs: c.faqs || undefined,
        learnersWorkAt: c.learnersWorkAt || undefined,
      },
    });
  }

  const count = await p.course.count();
  console.log(`✓ Seeded ${count} Courses successfully.`);
}

// 3. Seed Admissions (from admissions-data.json)
async function seedAdmissions(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 3/6 Seeding Admissions ---");

  const jsonPath = path.join(__dirname, "admissions-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No admissions-data.json found, skipping.");
    return;
  }
  const admissions = JSON.parse(fs.readFileSync(jsonPath, "utf8"));

  await p.admission.deleteMany({});
  for (const a of admissions) {
    const { id, ...data } = a;
    if (data.admissionDate) data.admissionDate = new Date(data.admissionDate);
    if (data.createdAt) data.createdAt = new Date(data.createdAt);
    if (data.updatedAt) data.updatedAt = new Date(data.updatedAt);
    await p.admission.create({ data });
  }

  const count = await p.admission.count();
  console.log(`✓ Seeded ${count} Admissions successfully.`);
}

// 4. Seed Alumni (from alumni-data.json)
async function seedAlumni(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 4/6 Seeding Alumni ---");

  const jsonPath = path.join(__dirname, "alumni-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No alumni-data.json found, skipping.");
    return;
  }
  const rawData = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Loaded ${rawData.length} records from alumni-data.json`);

  await p.alumni.deleteMany({});

  const alumniToInsert = rawData.map((item, index) => {
    let createdDate = new Date();
    if (item.createdAt) {
      const d = new Date(item.createdAt.replace(" ", "T") + "+05:30");
      if (!isNaN(d.getTime())) createdDate = d;
    }

    let updatedDate = createdDate;
    if (item.updatedAt) {
      const d = new Date(item.updatedAt.replace(" ", "T") + "+05:30");
      if (!isNaN(d.getTime())) updatedDate = d;
    }

    return {
      sNo: item.sNo || index + 1,
      name: item.name || "Alumnus",
      email: item.email || `alumni${index + 1}@counselindia.com`,
      mobile: item.mobile || "-",
      image: item.image || null,
      programName: item.programName || "Counselling Master Course",
      certificateNumber: item.certificateNumber || null,
      certificateUrl: item.certificateUrl || null,
      profession: item.profession || "Psychologist / Counsellor",
      skills: item.skills || null,
      isOnline: Boolean(item.isOnline),
      status: item.status || "Active",
      isApproved: item.isApproved !== undefined ? Boolean(item.isApproved) : true,
      createdAt: createdDate,
      updatedAt: updatedDate,
    };
  });

  const CHUNK_SIZE = 200;
  for (let i = 0; i < alumniToInsert.length; i += CHUNK_SIZE) {
    const chunk = alumniToInsert.slice(i, i + CHUNK_SIZE);
    await p.alumni.createMany({ data: chunk });
  }

  const count = await p.alumni.count();
  console.log(`✓ Seeded ${count} Alumni successfully.`);
}

// 5. Seed Counselors (from counselor-data.json)
async function seedCounselors(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 5/6 Seeding Counselors ---");

  const jsonPath = path.join(__dirname, "counselor-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No counselor-data.json found, skipping.");
    return;
  }
  const rawData = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Loaded ${rawData.length} records from counselor-data.json`);

  await p.counselor.deleteMany({});

  const counselorsToInsert = rawData.map((item, index) => {
    let createdDate = new Date();
    if (item.addedOn) {
      const d = new Date(item.addedOn.replace(" ", "T") + "+05:30");
      if (!isNaN(d.getTime())) createdDate = d;
    }

    let updatedDate = createdDate;
    if (item.updatedOn) {
      const d = new Date(item.updatedOn.replace(" ", "T") + "+05:30");
      if (!isNaN(d.getTime())) updatedDate = d;
    }

    return {
      sNo: item.sNo || index + 1,
      liveId: String(item.liveId || ""),
      name: item.name || "Counselor",
      email: item.email || `counselor${index + 1}@counselindia.com`,
      mobile: item.mobile || "-",
      address: item.address || "",
      city: item.city || "",
      country: item.country || "INDIA",
      designation: item.designation || "Counseling Psychologist",
      language: item.language || "English, Hindi",
      education: item.education || "",
      experience: String(item.experience || ""),
      specialty: item.specialty || "",
      specialty2: item.specialty2 || "",
      expertise: item.expertise || "",
      rciNumber: item.rciNumber || "",
      image: item.image || null,
      identityImage: item.identityImage || null,
      qualificationProof: item.qualificationProof || null,
      cvUrl: item.cvUrl || null,
      bankName: item.bankName || "",
      accountNumber: item.accountNumber || "",
      ifscCode: item.ifscCode || "",
      accountType: item.accountType || "Savings",
      accountHolderName: item.accountHolderName || "",
      userType: item.userType || "Counselor",
      isApproved: item.isApproved !== undefined ? Boolean(item.isApproved) : true,
      isFeatured: Boolean(item.isFeatured),
      isOnline: Boolean(item.isOnline),
      videoStatus: Boolean(item.videoStatus),
      videoPrice: item.videoPrice !== undefined ? Number(item.videoPrice) : 0,
      audioStatus: Boolean(item.audioStatus),
      audioPrice: item.audioPrice !== undefined ? Number(item.audioPrice) : 0,
      chatStatus: Boolean(item.chatStatus),
      chatPrice: item.chatPrice !== undefined ? Number(item.chatPrice) : 0,
      expectedCharges: item.expectedCharges !== undefined ? Number(item.expectedCharges) : 0,
      councellFees: item.councellFees !== undefined ? Number(item.councellFees) : 0,
      commission: item.commission !== undefined ? Number(item.commission) : 0,
      position: Number(item.position) || index + 1,
      about: item.about || "",
      achievements: item.achievements || "",
      whatBringsYou: item.whatBringsYou || "",
      status: item.status || "Active",
      forCourse: item.forCourse || "No",
      personalCounselling: item.personalCounselling || "No",
      addedOn: item.addedOn || null,
      updatedOn: item.updatedOn || null,
      createdAt: createdDate,
      updatedAt: updatedDate,
    };
  });

  const CHUNK_SIZE = 200;
  for (let i = 0; i < counselorsToInsert.length; i += CHUNK_SIZE) {
    const chunk = counselorsToInsert.slice(i, i + CHUNK_SIZE);
    await p.counselor.createMany({ data: chunk });
  }

  const count = await p.counselor.count();
  console.log(`✓ Seeded ${count} Counselors successfully.`);
}

// 6. Seed Course Leads (from course-leads-data.json)
async function seedCourseLeads(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 6/6 Seeding Course Leads ---");

  const jsonPath = path.join(__dirname, "course-leads-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No course-leads-data.json found, skipping.");
    return;
  }
  const rawData = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Loaded ${rawData.length} records from course-leads-data.json`);

  await p.courseLead.deleteMany({});

  const leadsToInsert = rawData.map((item, index) => {
    let createdDate = new Date();
    if (item.createdAt) {
      const d = new Date(item.createdAt);
      if (!isNaN(d.getTime())) createdDate = d;
    } else if (item.addedOn) {
      const parts = item.addedOn.trim().split(" ");
      if (parts.length >= 2) {
        const [dPart, tPart] = parts;
        const [day, month, year] = dPart.split("/");
        const isPm = tPart.toLowerCase().includes("pm");
        let [hours, mins] = tPart
          .replace(/(am|pm)/i, "")
          .split(":")
          .map(Number);
        if (isPm && hours < 12) hours += 12;
        if (!isPm && hours === 12) hours = 0;
        const isoStr = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:00+05:30`;
        const d = new Date(isoStr);
        if (!isNaN(d.getTime())) createdDate = d;
      }
    }

    return {
      sNo: item.sNo || index + 1,
      liveId: String(item.liveId || ""),
      userId: String(item.userId || ""),
      name: item.name || "Guest",
      email: item.email || "",
      mobile: item.mobile || "",
      courseName: item.courseName || "General Course Enquiry",
      relationshipManager: item.relationshipManager || "",
      customerSuccessManager: item.customerSuccessManager || "",
      status: item.status || "New",
      notes: item.notes || null,
      source: item.source || "Website",
      addedOn: item.addedOn || null,
      createdAt: createdDate,
      updatedAt: createdDate,
    };
  });

  const CHUNK_SIZE = 200;
  for (let i = 0; i < leadsToInsert.length; i += CHUNK_SIZE) {
    const chunk = leadsToInsert.slice(i, i + CHUNK_SIZE);
    await p.courseLead.createMany({ data: chunk });
  }

  const count = await p.courseLead.count();
  console.log(`✓ Seeded ${count} Course Leads successfully.`);
}

// 7. Seed Single Admin User
async function seedUser(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 7/7 Seeding Admin User ---");

  const adminEmail = process.env.ADMIN_DEFAULT_EMAIL;
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.warn(
      "⚠️ Warning: ADMIN_DEFAULT_EMAIL or ADMIN_DEFAULT_PASSWORD is not set in environment. Skipping admin user creation."
    );
    return null;
  }

  const hashedPassword = bcrypt.hashSync(adminPassword, 10);

  // Strictly only the single authentic admin user
  await p.user.deleteMany({});

  const user = await p.user.create({
    data: {
      name: "Superadmin",
      email: adminEmail,
      password: hashedPassword,
      role: "SUPERADMIN",
      phone: process.env.ADMIN_DEFAULT_PHONE,
      status: "Active",
      avatar:
        "https://res.cloudinary.com/dpa93copz/image/upload/v1791873114/counselindia/brand/counselindia-logo-icon.png",
    },
  });

  console.log(`✓ Seeded admin user: ${user.email} (${user.role})`);
  return user;
}

// Master Seed Function

// 8. Seed Personality Test
async function seedPersonalityTest(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 8/8 Seeding Personality Test ---");

  const infoPath = path.join(__dirname, "personality-info.json");
  const questionsPath = path.join(__dirname, "personality-questions.json");
  const tabResultsPath = path.join(__dirname, "personality-tab-results.json");

  // 1. Info
  if (fs.existsSync(infoPath)) {
    const infoData = JSON.parse(fs.readFileSync(infoPath, "utf8"));
    await p.personalityTestInfo.deleteMany({});
    const items = Array.isArray(infoData) ? infoData : [infoData];
    for (const item of items) {
      await p.personalityTestInfo.create({
        data: {
          liveId: item.liveId || item.id || "1",
          name: item.name || "Personality Test One",
          totalQuestions: item.totalQuestions || 10,
          subtitle: item.subtitle || "Test",
          instruction: item.instruction || "Know yourself better",
          status: item.status || "Active",
        },
      });
    }
    console.log(`✓ Seeded ${items.length} PersonalityTestInfo record.`);
  }

  // 2. Questions
  if (fs.existsSync(questionsPath)) {
    const questionsData = JSON.parse(fs.readFileSync(questionsPath, "utf8"));
    await p.personalityQuestion.deleteMany({});
    for (const q of questionsData) {
      await p.personalityQuestion.create({
        data: {
          liveId: q.liveId || q.id,
          question: q.question,
          answers: q.answers,
          position: q.position || 1,
          status: q.status || "Active",
        },
      });
    }
    console.log(`✓ Seeded ${questionsData.length} PersonalityQuestion records.`);
  }

  // 3. Tab Results
  if (fs.existsSync(tabResultsPath)) {
    const tabResultsData = JSON.parse(fs.readFileSync(tabResultsPath, "utf8"));
    await p.personalityTabResult.deleteMany({});
    for (const tr of tabResultsData) {
      await p.personalityTabResult.create({
        data: {
          liveId: tr.liveId || tr.id,
          name: tr.name,
          description: tr.description,
          points: tr.points || "1",
          status: tr.status || "Active",
        },
      });
    }
    console.log(`✓ Seeded ${tabResultsData.length} PersonalityTabResult records.`);
  }
}

// 9. Seed Blogs (from blogs-data.json + blogs-seo-data.json, exported from the old admin)
// Full reset like the other steps: all blogs are deleted and re-created from the files, with their
// SEO (meta title/description/keywords, canonical URL) and tags. Images keep their original URLs /
// embedded form — nothing is uploaded.
async function seedBlogs(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 9/11 Seeding Blogs ---");

  const jsonPath = path.join(__dirname, "blogs-data.json");
  const seoPath = path.join(__dirname, "blogs-seo-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No blogs-data.json found, skipping.");
    return;
  }
  const blogs = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  // Old SEO entries sometimes use different letter case in the slug → match case-insensitively
  const seoMap = new Map(
    fs.existsSync(seoPath)
      ? Object.entries(JSON.parse(fs.readFileSync(seoPath, "utf8"))).map(([k, v]) => [
          k.trim().toLowerCase(),
          v,
        ])
      : []
  );
  const cleanList = (v) => {
    const seen = new Set();
    const items = String(v || "")
      .split(",")
      .map((x) => x.trim())
      .filter((x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()));
    return items.length ? items.join(", ") : null;
  };

  await p.blog.deleteMany({});

  const seen = new Set();
  for (const b of blogs) {
    const slug = (b.slug || "").trim();
    if (!slug || !b.title || seen.has(slug)) continue;
    seen.add(slug);

    const extra = seoMap.get(slug.toLowerCase()) || {};
    const pick = (k) => (extra[k] || b[k] || "").toString().trim() || null;

    await p.blog.create({
      data: {
        title: b.title.trim(),
        slug,
        content: b.content,
        coverImage: b.coverImage || null,
        authorName:
          !b.authorName || b.authorName.trim() === "Author" ? "Counsel India" : b.authorName.trim(),
        category: (b.category || "").trim().replace(/[:\s]+$/, "") || null,
        metaTitle: pick("metaTitle"),
        metaDescription: pick("metaDescription"),
        metaKeywords: cleanList(pick("metaKeywords")),
        canonicalUrl: pick("canonicalUrl"),
        ogImage: pick("ogImage"),
        tags: cleanList(pick("tags")),
        status: b.status === "Draft" ? "Draft" : "Published",
        publishedAt: b.publishedAt ? new Date(`${b.publishedAt}T00:00:00+05:30`) : new Date(),
      },
    });
  }

  const count = await p.blog.count();
  console.log(`✓ Seeded ${count} Blogs successfully.`);
}

// 10. Seed Staff Roles & Staff (from staff-roles-data.json, exported from the old admin)
// Roles are reset and re-created from the file. Staff are matched by email: new staff are created
// INACTIVE with no usable password (a Super Admin sets their password and activates them in
// Admin → Staff & Roles); existing staff keep their password/status and get the role from the file.
async function seedStaffAndRoles(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 10/11 Seeding Staff Roles & Staff ---");

  const jsonPath = path.join(__dirname, "staff-roles-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No staff-roles-data.json found, skipping.");
    return;
  }
  const { roles = [], staff = [] } = JSON.parse(fs.readFileSync(jsonPath, "utf8"));

  await p.role.deleteMany({}); // users' roleId is cleared automatically (ON DELETE SET NULL)
  const roleIds = {};
  for (const r of roles) {
    const role = await p.role.create({ data: { name: r.name, permissions: r.permissions || [] } });
    roleIds[r.name] = role.id;
  }

  let created = 0;
  for (const s of staff) {
    const email = String(s.email || "")
      .trim()
      .toLowerCase();
    if (!email) continue;
    const roleId = roleIds[s.role] || null;
    const existing = await p.user.findUnique({ where: { email } });
    if (existing) {
      if (existing.role !== "SUPERADMIN") {
        await p.user.update({ where: { id: existing.id }, data: { role: "STAFF", roleId } });
      }
      continue;
    }
    await p.user.create({
      data: {
        name: s.name || email,
        email,
        phone: s.phone || null,
        role: "STAFF",
        roleId,
        status: "Inactive",
        // Random, never shared — the Super Admin sets a real password when activating
        password: bcrypt.hashSync(require("crypto").randomBytes(24).toString("hex"), 10),
      },
    });
    created++;
  }

  console.log(
    `✓ Seeded ${roles.length} Roles and ${created} new Staff (inactive until a Super Admin sets their password).`
  );
}

// 11. Seed Page SEO (from page-seo-data.json, imported from the old admin's Page SEO list)
// Only ADDS pages that have no SEO yet — anything already saved in Admin → Page SEO is kept.
async function seedPageSeo(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 11/11 Seeding Page SEO ---");

  const jsonPath = path.join(__dirname, "page-seo-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No page-seo-data.json found, skipping.");
    return;
  }
  const { rows = [] } = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const result = await p.pageSeo.createMany({
    data: rows.map((r) => ({
      path: r.path,
      pageName: r.pageName || r.path,
      metaTitle: r.metaTitle || null,
      metaDescription: r.metaDescription || null,
      metaKeywords: r.metaKeywords || null,
      ogImage: r.ogImage || null,
      updatedBy: "Imported from old admin",
    })),
    skipDuplicates: true, // path is unique → existing pages are left untouched
  });
  console.log(
    `✓ Seeded ${result.count} Page SEO entries (${rows.length - result.count} already existed and were kept).`
  );
}

// 12. Seed About Members (Core Team, Advisors & Consultants)
async function seedTeamMembers(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 12/12 Seeding About Team Members (Core, Advisors & Consultants) ---");
  const jsonPath = path.join(__dirname, "team-members-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No team-members-data.json found, skipping.");
    return;
  }
  const members = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Found ${members.length} team members to seed...`);

  for (const m of members) {
    const existing = await p.aboutMember.findFirst({
      where: { name: m.name, category: m.category },
    });
    if (existing) {
      await p.aboutMember.update({
        where: { id: existing.id },
        data: {
          designation: m.designation,
          image: m.image || null,
          order: m.order,
          isActive: m.isActive,
        },
      });
    } else {
      await p.aboutMember.create({
        data: {
          name: m.name,
          designation: m.designation,
          image: m.image || null,
          category: m.category,
          order: m.order,
          isActive: m.isActive,
        },
      });
    }
  }
  console.log("✓ About team members seeded successfully");
}

// 13. Seed Accreditations, Associations & UGC Universities
async function seedAccreditations(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 13/14 Seeding Accreditations & UGC Universities ---");
  const jsonPath = path.join(__dirname, "accreditations-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No accreditations-data.json found, skipping.");
    return;
  }
  const items = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Found ${items.length} accreditations to seed...`);

  for (const item of items) {
    const existing = await p.accreditation.findFirst({
      where: { title: item.title },
    });
    if (existing) {
      await p.accreditation.update({
        where: { id: existing.id },
        data: {
          subtitle: item.subtitle || null,
          description: item.description || null,
          logo: item.logo || null,
          link: item.link || null,
          category: item.category || "association",
          order: item.order || 0,
          isActive: item.isActive !== false,
        },
      });
    } else {
      await p.accreditation.create({
        data: {
          title: item.title,
          subtitle: item.subtitle || null,
          description: item.description || null,
          logo: item.logo || null,
          link: item.link || null,
          category: item.category || "association",
          order: item.order || 0,
          isActive: item.isActive !== false,
        },
      });
    }
  }
  console.log("✓ Accreditations seeded successfully");
}

// 14. Seed Podcasts
async function seedPodcasts(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 14/14 Seeding YouTube Podcasts ---");
  const jsonPath = path.join(__dirname, "podcasts-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No podcasts-data.json found, skipping.");
    return;
  }
  const items = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Found ${items.length} podcasts to seed...`);

  // Remove old placeholder podcasts (fake videos/guests) seeded by earlier versions
  const placeholderTitles = [
    "The Psychology of Mental Resilience & Overcoming Anxiety",
    "Why India Needs 1 Million Counsellors | Career in Psychology",
    "Child Psychology, Parenting & Modern School Dynamics",
    "Decoding Emotional Intelligence & Workplace Relationships",
  ];
  const removed = await p.podcast.deleteMany({
    where: { title: { in: placeholderTitles } },
  });
  if (removed.count) console.log(`Removed ${removed.count} placeholder podcasts`);

  for (const item of items) {
    const existing = await p.podcast.findFirst({
      where: { title: item.title },
    });
    if (existing) {
      await p.podcast.update({
        where: { id: existing.id },
        data: {
          youtubeUrl: item.youtubeUrl,
          youtubeId: item.youtubeId || null,
          thumbnail: item.thumbnail || null,
          guest: item.guest || null,
          host: item.host || "Counsel India",
          duration: item.duration || null,
          description: item.description || null,
          category: item.category || "Mental Health",
          order: item.order || 0,
          isActive: item.isActive !== false,
        },
      });
    } else {
      await p.podcast.create({
        data: {
          title: item.title,
          youtubeUrl: item.youtubeUrl,
          youtubeId: item.youtubeId || null,
          thumbnail: item.thumbnail || null,
          guest: item.guest || null,
          host: item.host || "Counsel India",
          duration: item.duration || null,
          description: item.description || null,
          category: item.category || "Mental Health",
          order: item.order || 0,
          isActive: item.isActive !== false,
        },
      });
    }
  }
  console.log("✓ Podcasts seeded successfully");
}

// 15. Seed Ebooks (from ebooks-data.json). Only adds e-books that are missing (matched by
// slug), so edits made in Admin → Ebooks are never overwritten by a re-run.
async function seedEbooks(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 15/15 Seeding Ebooks ---");
  const jsonPath = path.join(__dirname, "ebooks-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No ebooks-data.json found, skipping.");
    return;
  }
  const items = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const result = await p.ebook.createMany({
    data: items.map((item, idx) => ({
      name: item.name,
      slug: item.slug,
      image: item.image,
      downloadUrl: item.downloadUrl,
      category: item.category || null,
      order: item.order ?? idx + 1,
      isActive: item.isActive !== false,
    })),
    skipDuplicates: true,
  });
  console.log(
    `✓ Ebooks seeded: ${result.count} added, ${items.length - result.count} already present`
  );
}

// 16. Seed Events (from events-data.json). Only adds events that are missing (matched by
// slug), so edits made in Admin → Events are never overwritten by a re-run.
async function seedEvents(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 16/16 Seeding Events ---");
  const jsonPath = path.join(__dirname, "events-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No events-data.json found, skipping.");
    return;
  }
  const items = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const result = await p.event.createMany({
    data: items.map((item, idx) => ({
      slug: item.slug,
      name: item.name,
      thumbnail: item.thumbnail,
      banner: item.banner || null,
      date: item.date,
      time: item.time || null,
      type: item.type || "Online",
      address: item.address || null,
      price: item.price ?? 0,
      seats: item.seats || null,
      paymentLink: item.paymentLink || null,
      about: item.about || [],
      perks: item.perks || [],
      areasFocused: item.areasFocused || [],
      keyBenefits: item.keyBenefits || [],
      keyFeatures: item.keyFeatures && item.keyFeatures.length ? item.keyFeatures : undefined,
      speakers: item.speakers || [],
      faqs: item.faqs || [],
      showOnHome: Boolean(item.showOnHome),
      homeOrder: item.homeOrder ?? 0,
      order: item.order ?? idx + 1,
      isActive: item.isActive !== false,
    })),
    skipDuplicates: true,
  });
  console.log(
    `✓ Events seeded: ${result.count} added, ${items.length - result.count} already present`
  );
}

// 17. Seed Job Openings (from job-openings-data.json). Only adds openings that are missing
// (matched by slug), so edits made in Admin → Job Openings are never overwritten by a re-run.
async function seedJobOpenings(prismaInstance) {
  const p = prismaInstance || prisma;
  console.log("--- 17/17 Seeding Job Openings ---");
  const jsonPath = path.join(__dirname, "job-openings-data.json");
  if (!fs.existsSync(jsonPath)) {
    console.log("No job-openings-data.json found, skipping.");
    return;
  }
  const items = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const result = await p.jobOpening.createMany({
    data: items.map((item, idx) => ({
      title: item.title,
      slug: item.slug,
      summary: item.summary || "",
      description: item.description || "",
      applyUrl: item.applyUrl,
      order: item.order ?? idx + 1,
      isActive: item.isActive !== false,
    })),
    skipDuplicates: true,
  });
  console.log(
    `✓ Job openings seeded: ${result.count} added, ${items.length - result.count} already present`
  );
}

async function main() {
  console.log("==================================================");
  console.log("🚀 Starting Counsel India CMS Database Seeder");
  console.log("==================================================");

  try {
    await seedUser(prisma);
    await seedSettings(prisma);
    await seedCourses(prisma);
    await seedAdmissions(prisma);
    await seedAlumni(prisma);
    await seedCounselors(prisma);
    await seedCourseLeads(prisma);
    await seedPersonalityTest(prisma);
    await seedBlogs(prisma);
    await seedStaffAndRoles(prisma);
    await seedPageSeo(prisma);
    await seedTeamMembers(prisma);
    await seedAccreditations(prisma);
    await seedPodcasts(prisma);
    await seedEbooks(prisma);
    await seedEvents(prisma);
    await seedJobOpenings(prisma);

    console.log("==================================================");
    console.log("✅ All seeds completed successfully!");
    console.log("==================================================");
  } catch (error) {
    console.error("❌ Seeding failed with error:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

module.exports = {
  main,
  seedUser,
  seedSettings,
  seedCourses,
  seedAdmissions,
  seedAlumni,
  seedCounselors,
  seedCourseLeads,
  seedPersonalityTest,
  seedBlogs,
  seedStaffAndRoles,
  seedPageSeo,
  seedTeamMembers,
  seedAccreditations,
  seedPodcasts,
  seedEbooks,
  seedEvents,
  seedJobOpenings,
};

if (require.main === module) {
  main();
}
