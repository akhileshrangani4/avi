import { ConnectSection } from 'app/components/connect-section';
import { Badge, CurrentWorkSection } from 'app/components/current-work-section';
import { HeroSection } from 'app/components/hero-section';
import { PhotoGridSection } from 'app/components/photo-grid-section';
import { ProjectsSection } from 'app/components/projects-section';
import { WritingSection } from 'app/components/writing-section';
import { getBlogPosts } from 'app/db/blog';
import { latestRelease } from 'app/music/songs';
import { userData } from 'lib/data';
import { hero, projects, workItems } from 'lib/site';
import { personJsonLd } from 'lib/structured-data';
import Image from 'next/image';
import Link from 'next/link';
import me from 'public/images/home/me.jpg';
import me2 from 'public/images/home/me2.jpg';
import me3 from 'public/images/home/me3.jpg';

export const metadata = {
  alternates: {
    canonical: '/',
  },
};

export default function Page() {
  const allBlogs = getBlogPosts();
  const sortedBlogs = allBlogs.sort((a, b) => {
    if (new Date(a.metadata.publishedAt) > new Date(b.metadata.publishedAt)) {
      return -1;
    }
    return 1;
  });

  const heroData = hero;

  const photoData = [
    { src: me.src, alt: 'Me' },
    { src: me3.src, alt: 'University' },
    { src: me2.src, alt: 'Washington DC' },
  ];

  const workData = workItems.map(item => (
    <p key={item.key}>
      {item.segments.map((segment, index) =>
        typeof segment === 'string' ? (
          segment
        ) : (
          <Badge key={index} href={segment.href} underline={true}>
            {segment.text}
          </Badge>
        )
      )}
    </p>
  ));

  const projectsData = projects;

  const writingData = sortedBlogs.map(blog => ({
    title: blog.metadata.title,
    summary: blog.metadata.summary,
    slug: blog.slug,
    publishedAt: blog.metadata.publishedAt,
  }));

  const connectData = [
    { name: 'x', url: userData.x, external: true },
    { name: 'linkedin', url: userData.linkedin, external: true },
    { name: 'github', url: userData.github, external: true },
    { name: 'email', url: `mailto:${userData.email}`, external: true },
  ];

  return (
    <section>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd()),
        }}
      />
      <HeroSection {...heroData} />
      <PhotoGridSection photos={photoData} />
      <CurrentWorkSection title="now" workItems={workData} />
      <WritingSection posts={writingData} maxPosts={3} />
      <ProjectsSection projects={projectsData} />

      {/* latest release */}
      <div className="mb-12 animate-enter animate-enter-5">
        <h2 className="text-xs font-medium mb-4 text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">
          latest release
        </h2>
        <Link
          href={`/music/${latestRelease.slug}`}
          className="flex items-center gap-4 group"
        >
          <Image
            src={latestRelease.cover}
            alt={`${latestRelease.title} cover art`}
            width={80}
            height={80}
            className="rounded-lg"
          />
          <div>
            <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 group-hover:underline underline-offset-[3px] decoration-[0.5px]">
              {latestRelease.title}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              {latestRelease.meta} &middot; 2026
            </p>
          </div>
        </Link>
      </div>

      <div className="mb-12 animate-enter animate-enter-6">
        <h2 className="text-xs font-medium mb-4 text-neutral-400 dark:text-neutral-500 uppercase tracking-widest">
          connect
        </h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
          {userData.name} &middot; {userData.email}
        </p>
        <div className="flex gap-5">
          {connectData.map((link, index) => (
            <a
              key={index}
              href={link.url}
              {...(link.external
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
              className="inline-block -mx-2 -my-3 px-2 py-3 text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 underline decoration-neutral-200 dark:decoration-neutral-800 underline-offset-[3px] decoration-[0.5px] hover:decoration-neutral-500 dark:hover:decoration-neutral-400"
            >
              {link.name}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
