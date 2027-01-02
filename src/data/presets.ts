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
    badge: 'Big-City Dream',
    badgeZh: '大城市梦校',
    title: 'Big-City Dream · NYU Econ',
    titleZh: '大城市梦校 · 纽约大学经济',
    storyLine: 'You earned the New York acceptance. Preview what your first year in the city looks like once work begins.',
    storyLineZh: '拼来的纽约名校录取，先看看毕业第一年在曼哈顿工作生活真实是什么节奏。',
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
    badge: 'In-State Path',
    badgeZh: '本州公立路线',
    title: 'In-State Path · UMN CS',
    titleZh: '本州公立路线 · 明尼苏达 CS',
    storyLine: 'Staying in-state with lower tuition. See how much room that opens up in your first years after graduation.',
    storyLineZh: '留在州内享受本州学费，看看毕业后头几年能多出多少选择余地和喘息空间。',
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
    badge: 'Part-Time & Aid',
    badgeZh: '兼职与资助组合',
    title: 'Part-Time & Aid · UT MechE',
    titleZh: '兼职与资助组合 · 德州奥斯汀机械',
    storyLine: 'Pairing an 8-hour campus job with a bit of family help. See how steady small moves shift the numbers.',
    storyLineZh: '每周 8 小时校内兼职加上家里帮衬一点，看看这些踏实的做法能把数字拉松多少。',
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
