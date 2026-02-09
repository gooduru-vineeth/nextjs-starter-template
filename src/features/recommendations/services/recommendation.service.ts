interface Recommendation {
  title: string;
  description: string;
}

export const recommendationService = {
  async getRecommendations(_userId: string): Promise<Recommendation[]> {
    // Placeholder recommendations until AI integration is complete
    return [
      {
        title: 'Introduction to Machine Learning',
        description:
          'A beginner-friendly guide covering the fundamentals of machine learning algorithms and applications.'
      },
      {
        title: 'The Art of Clear Writing',
        description:
          'Practical techniques for improving writing clarity, structure, and reader engagement.'
      },
      {
        title: 'Understanding Modern Web Architecture',
        description:
          'An overview of contemporary web development patterns including microservices, serverless, and edge computing.'
      },
      {
        title: 'Mindful Reading Habits',
        description:
          'Strategies for deeper comprehension and retention when consuming written content.'
      },
      {
        title: 'Data Visualization Best Practices',
        description:
          'How to present complex data in intuitive and accessible visual formats.'
      }
    ];
  }
};
