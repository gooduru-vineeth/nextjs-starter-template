import { Button } from '@/components/ui/button';
import { IconBrandGithub } from '@tabler/icons-react';

// Update the href below with your own GitHub repository URL
const GITHUB_REPO_URL = 'https://github.com/your-username/your-repo';

export default function CtaGithub() {
  return (
    <Button variant='ghost' asChild size='sm' className='group hidden sm:flex'>
      <a
        href={GITHUB_REPO_URL}
        rel='noopener noreferrer'
        target='_blank'
        className='dark:text-foreground transition-colors duration-300 hover:text-[#24292e] dark:hover:text-yellow-400'
      >
        <IconBrandGithub className='transition-transform duration-300 group-hover:animate-bounce' />
      </a>
    </Button>
  );
}
