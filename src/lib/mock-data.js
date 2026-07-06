export const MOCK_USER = {
  name: "Anthony Mbuvi",
  initials: "AM",
  id: "DL-2024-00847",
  email: "anthony.mbuvi@email.com",
  phone: "+254 712 345 678",
  about:
    "Experienced professional with a passion for quality service. Reliable, trustworthy, and dedicated to exceeding expectations.",
  rating: 4.7,
  reviewCount: 24,
};

export const MOCK_EMPLOYER_JOBS = [
  {
    id: "1",
    title: "Live-in Nanny",
    period: "Month Job",
    attendee: "Grace Wanjiku",
    salary: "KES 35,000",
    location: "Westlands, Nairobi",
    description:
      "Looking for an experienced live-in nanny to care for two children aged 3 and 6. Duties include meal preparation, school drop-offs, and light housekeeping.",
    role: "Nanny",
    status: "active",
  },
  {
    id: "2",
    title: "House Cleaner",
    period: "Week Job",
    attendee: "Mary Akinyi",
    salary: "KES 8,000",
    location: "Karen, Nairobi",
    description:
      "Weekly deep cleaning for a 4-bedroom home. Must be thorough and bring own supplies.",
    role: "Cleaner",
    status: "active",
  },
  {
    id: "3",
    title: "Personal Cook",
    period: "Day Job",
    attendee: "Pending",
    salary: "KES 2,500",
    location: "Kilimani, Nairobi",
    description:
      "Daily meal preparation for a family of four. Must be skilled in both local and continental cuisine.",
    role: "Cook",
    status: "open",
  },
];

export const MOCK_APPLICANTS = [
  {
    id: "1",
    name: "Grace Wanjiku",
    rating: 4.8,
    expectedSalary: "KES 32,000",
    about:
      "Certified nanny with 5 years of experience caring for children of all ages. First aid certified.",
    skills: ["Childcare", "First Aid", "Meal Prep"],
    age: 28,
  },
  {
    id: "2",
    name: "Faith Njeri",
    rating: 4.5,
    expectedSalary: "KES 30,000",
    about:
      "Passionate about early childhood development. Experienced with infants and toddlers.",
    skills: ["Infant Care", "Tutoring", "Swimming"],
    age: 26,
  },
  {
    id: "3",
    name: "Lucy Mwangi",
    rating: 4.2,
    expectedSalary: "KES 28,000",
    about:
      "Reliable and patient nanny. Great references from previous employers.",
    skills: ["Childcare", "Housekeeping"],
    age: 32,
  },
  {
    id: "4",
    name: "Jane Ochieng",
    rating: 4.6,
    expectedSalary: "KES 31,000",
    about:
      "Experienced live-in nanny with background in Montessori education.",
    skills: ["Montessori", "Childcare", "Cooking"],
    age: 30,
  },
];

export const MOCK_ATTENDEE_JOBS = [
  {
    id: "1",
    title: "Live-in Nanny",
    period: "Month Job",
    employer: "Sarah Kamau",
    location: "Westlands, Nairobi",
    salary: "KES 35,000",
    description:
      "Looking for an experienced live-in nanny to care for two children aged 3 and 6. Duties include meal preparation, school drop-offs, and light housekeeping.",
    role: "Nanny",
  },
  {
    id: "2",
    title: "House Cleaner",
    period: "Week Job",
    employer: "David Omondi",
    location: "Karen, Nairobi",
    salary: "KES 8,000",
    description:
      "Weekly deep cleaning for a 4-bedroom home. Must be thorough and bring own supplies.",
    role: "Cleaner",
  },
  {
    id: "3",
    title: "Groundsman",
    period: "Month Job",
    employer: "Peter Mutua",
    location: "Runda, Nairobi",
    salary: "KES 15,000",
    description:
      "Maintain garden and lawn for a residential property. Experience with landscaping preferred.",
    role: "Groundsman",
  },
  {
    id: "4",
    title: "Personal Cook",
    period: "Day Job",
    employer: "Anne Wambui",
    location: "Kilimani, Nairobi",
    salary: "KES 2,500",
    description:
      "Daily meal preparation for a family of four. Must be skilled in both local and continental cuisine.",
    role: "Cook",
  },
];

export const MOCK_APPLICATIONS = [
  {
    id: "1",
    title: "Live-in Nanny",
    status: "Approved",
    period: "Month Job",
    employer: "Sarah Kamau",
    salary: "KES 35,000",
    description:
      "Looking for an experienced live-in nanny to care for two children aged 3 and 6.",
  },
  {
    id: "2",
    title: "House Cleaner",
    status: "Pending",
    period: "Week Job",
    employer: "David Omondi",
    salary: "KES 8,000",
    description: "Weekly deep cleaning for a 4-bedroom home.",
  },
  {
    id: "3",
    title: "Groundsman",
    status: "Rejected",
    period: "Month Job",
    employer: "Peter Mutua",
    salary: "KES 15,000",
    description: "Maintain garden and lawn for a residential property.",
  },
];

export const MOCK_ACTIVE_TASKS = [
  {
    id: "1",
    title: "Live-in Nanny",
    employer: "Sarah Kamau",
    rating: 4.9,
    paidSalary: "KES 35,000",
    period: "Month Job",
    description:
      "Caring for two children aged 3 and 6. Duties include meal preparation and school drop-offs.",
  },
  {
    id: "2",
    title: "House Cleaner",
    employer: "David Omondi",
    rating: 4.5,
    paidSalary: "KES 8,000",
    period: "Week Job",
    description: "Weekly deep cleaning for a 4-bedroom home.",
  },
];

export const MOCK_REVIEWS = [
  { author: "Sarah K.", rating: 5, text: "Excellent work ethic and very reliable." },
  { author: "David O.", rating: 4, text: "Great communication and always on time." },
  { author: "Peter M.", rating: 5, text: "Highly recommend. Professional and skilled." },
];

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}
