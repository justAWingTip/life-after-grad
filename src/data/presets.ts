import { StudentInput } from '../types/gradbuddy';

export interface PresetScenario {
  id: string;
  badge: string;
  badgeZh: string;
  title: string;
  titleZh: string;
  storyLine: string;
  storyLineZh: string;
  subtitle: string;
  subtitleZh: string;
  compareHint: 'in-state-public' | 'private-dream';
  cityId: string;
  housingChoice: 'family' | 'roommates' | 'solo';
  foodChoice: 'cook' | 'balanced' | 'dining';
  transitChoice: 'transit' | 'car';
  onParentsInsurance: boolean;
  contribute401k: boolean;
  input: StudentInput;
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'nyu-econ',
    badge: 'Dream School Pull',
    badgeZh: '梦校诱惑',
    title: 'Dream School Pull · NYU Econ',
    titleZh: '梦校诱惑 · 纽约大学经济',
    storyLine: 'Everyone tells you to take the hoodie. What does rent at 22 feel like?',
    storyLineZh: '所有人都祝贺你拿到名校录取，但 22 岁在纽约交房租到底有多喘？',
    subtitle: 'Private · New York City',
    subtitleZh: '高学费私立 · 纽约市',
    compareHint: 'in-state-public',
    cityId: 'new-york',
    housingChoice: 'roommates',
    foodChoice: 'balanced',
    transitChoice: 'transit',
    onParentsInsurance: false,
    contribute401k: true,
    input: {
      collegeState: 'NY',
      collegeId: '193900',
      collegeName: 'New York University',
      degreeType: 'bachelors',
      major: 'Economics',
      homeState: 'NY',
      housing: 'on_campus',
      familyIncome: 65000,
      parentContribution: 0,
      workContribution: 0,
      externalScholarship: 0,
    },
  },
  {
    id: 'mn-cs',
    badge: 'In-State Smart Play',
    badgeZh: '州立清醒派',
    title: 'In-State Smart Play · UMN CS',
    titleZh: '州立清醒派 · 明尼苏达 CS',
    storyLine: 'Skip the private-school flex. See how much freedom you buy back at 22.',
    storyLineZh: '放弃名校光环选本州公立，看看 22 岁能多换回多少底气与自由。',
    subtitle: 'In-state · Minneapolis',
    subtitleZh: '州内公立 · 明尼阿波利斯',
    compareHint: 'private-dream',
    cityId: 'minneapolis',
    housingChoice: 'roommates',
    foodChoice: 'balanced',
    transitChoice: 'transit',
    onParentsInsurance: true,
    contribute401k: true,
    input: {
      collegeState: 'MN',
      collegeId: '174066',
      collegeName: 'University of Minnesota-Twin Cities',
      degreeType: 'bachelors',
      major: 'Computer Science',
      homeState: 'MN',
      housing: 'on_campus',
      familyIncome: 65000,
      parentContribution: 0,
      workContribution: 0,
      externalScholarship: 0,
    },
  },
  {
    id: 'ut-me',
    badge: 'Working Through It',
    badgeZh: '打工硬扛派',
    title: 'Working Through It · UT MechE',
    titleZh: '打工硬扛派 · 德州奥斯汀机械',
    storyLine: '8 hrs/wk campus job plus a little family help. Does the grind pay off?',
    storyLineZh: '每周 8 小时校内兼职加家里帮一点，这份辛苦到底换回了什么？',
    subtitle: '+$3.5k/yr job · Austin',
    subtitleZh: '+$3.5k/年兼职 · 奥斯汀',
    compareHint: 'private-dream',
    cityId: 'austin',
    housingChoice: 'roommates',
    foodChoice: 'cook',
    transitChoice: 'car',
    onParentsInsurance: true,
    contribute401k: true,
    input: {
      collegeState: 'TX',
      collegeId: '228778',
      collegeName: 'The University of Texas at Austin',
      degreeType: 'bachelors',
      major: 'Mechanical Engineering',
      homeState: 'TX',
      housing: 'on_campus',
      familyIncome: 55000,
      parentContribution: 2000,
      workContribution: 3500,
      externalScholarship: 0,
    },
  },
];
