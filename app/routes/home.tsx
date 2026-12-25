import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/home";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "~/components/ui/card";
import { BookOpen, GraduationCap, Users, ArrowRight, User } from "lucide-react";
import { CourseImage } from "~/components/course-image";
import { UserAvatar } from "~/components/user-avatar";
import { DevUI } from "~/components/dev-ui";
import { ThemePicker } from "~/components/theme-picker";
import { PrototypeSwitcher } from "~/components/prototype-switcher";
import {
  LANDING_VARIANT_NAMES,
  LANDING_VARIANT_OPTIONS,
  LANDING_VARIANT_PARAM,
  landingVariant,
  landingVariantClass,
} from "~/modules/landing-prototype";
import { landingPage } from "~/modules/landing/index.server";
import type { FeaturedCourse } from "~/modules/landing/index.server";
import { cn } from "~/lib/utils";
import { getCurrentUserId, getDevCountry } from "~/lib/session";
import { getCountryTierInfo, COUNTRIES } from "~/lib/ppp";
import { eq } from "drizzle-orm";
import { db } from "~/db";
import { users } from "~/db/schema";

function getAllUsers() {
  return db.select().from(users).all();
}

function getUserById(id: number) {
  return db.select().from(users).where(eq(users.id, id)).get();
}

export function meta() {
  return [
    { title: "Cadence — Learn at your own pace" },
    {
      name: "description",
      content:
        "A modern course platform for developers. Browse courses, track your progress, and learn at your own pace.",
    },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  // One course for the hero spotlight, up to three more for the grid.
  const landing = landingPage.get(4);
  const users = getAllUsers();
  const currentUserId = await getCurrentUserId(request);
  const currentUser = currentUserId ? getUserById(currentUserId) : null;
  const devCountry = await getDevCountry(request);
  const countryTierInfo = getCountryTierInfo(devCountry);

  return {
    ...landing,
    users: users.map((u) => ({ id: u.id, name: u.name, role: u.role })),
    currentUser: currentUser
      ? { id: currentUser.id, name: currentUser.name, role: currentUser.role }
      : null,
    devCountry,
    countryTierInfo,
    countries: COUNTRIES,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const {
    featuredCourses,
    totalCourses,
    totalCategories,
    studentCount,
    studentFaces,
    users,
    currentUser,
    devCountry,
    countryTierInfo,
    countries,
  } = loaderData;
  const [spotlight, ...gridCourses] = featuredCourses;
  const [searchParams] = useSearchParams();
  const variant = import.meta.env.DEV
    ? landingVariant(searchParams.get(LANDING_VARIANT_PARAM))
    : null;

  return (
    <div
      className={cn("min-h-screen bg-background", landingVariantClass(variant))}
    >
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo className="text-2xl" />
          <nav aria-label="Primary" className="flex items-center gap-6">
            <Link
              to="/courses"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Courses
            </Link>
            <ThemePicker className="border-none shadow-none" />
            {currentUser ? (
              <Button asChild size="sm" className="lp-neu lp-neu-accent">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Log In
                </Link>
                <Button asChild size="sm" className="lp-neu lp-neu-accent">
                  <Link to="/signup">Sign Up</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="lp-neu-panel">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              <span className="size-2 rounded-full bg-spark" />
              Learn at your own pace
            </p>
            <h1 className="text-5xl font-black tracking-tight sm:text-6xl">
              Learn to code,
              <br />
              <span className="text-primary">find your rhythm</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg font-medium text-muted-foreground">
              Structured courses built by experienced instructors. Track your
              progress, take quizzes, and build real-world skills.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button asChild size="lg" className="lp-neu lp-neu-accent">
                <Link to="/courses">
                  Browse Courses
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="lp-neu">
                <Link to="/signup">Create free account</Link>
              </Button>
            </div>
            {studentFaces.length > 0 && (
              <div className="mt-12 flex items-center gap-4">
                <div className="flex -space-x-3">
                  {studentFaces.map((student) => (
                    <UserAvatar
                      key={student.id}
                      name={student.name}
                      avatarUrl={student.avatarUrl}
                      className="size-10 border-2 border-background"
                    />
                  ))}
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  Join{" "}
                  <span className="font-bold text-foreground">
                    {studentCount}
                  </span>{" "}
                  students already learning on Cadence
                </p>
              </div>
            )}
          </div>

          {spotlight && <CourseCard course={spotlight} featured />}
        </div>
      </section>

      <section className="lp-neu-band border-y border-border bg-primary py-16 text-primary-foreground">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 sm:grid-cols-3">
          <div className="lp-neu-stat">
            <div className="lp-neu-stat-icon mb-3 flex size-12 items-center justify-center rounded-lg bg-primary-foreground/15">
              <BookOpen className="size-6" />
            </div>
            <p className="font-display text-4xl font-black">{totalCourses}</p>
            <p className="lp-neu-muted text-sm font-medium text-primary-foreground/80">
              Available Courses
            </p>
          </div>
          <div className="lp-neu-stat">
            <div className="lp-neu-stat-icon mb-3 flex size-12 items-center justify-center rounded-lg bg-primary-foreground/15">
              <GraduationCap className="size-6" />
            </div>
            <p className="font-display text-4xl font-black">
              {totalCategories}
            </p>
            <p className="lp-neu-muted text-sm font-medium text-primary-foreground/80">
              Categories
            </p>
          </div>
          <div className="lp-neu-stat">
            <div className="lp-neu-stat-icon mb-3 flex size-12 items-center justify-center rounded-lg bg-primary-foreground/15">
              <Users className="size-6" />
            </div>
            <p className="font-display text-4xl font-black">Self-paced</p>
            <p className="lp-neu-muted text-sm font-medium text-primary-foreground/80">
              Learn on your schedule
            </p>
          </div>
        </div>
      </section>

      {gridCourses.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <h2 className="text-3xl font-black tracking-tight">
                Featured Courses
              </h2>
              <p className="mt-2 text-muted-foreground">
                Start learning with our most popular courses
              </p>
            </div>
            <Button asChild variant="outline" className="lp-neu">
              <Link to="/courses">
                View all
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gridCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>
      )}

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Logo className="text-xl" />
            <p className="mt-1 text-sm text-muted-foreground">
              Structured courses, learned at your own pace.
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="flex items-center gap-6 text-sm font-medium text-muted-foreground"
          >
            <Link
              to="/courses"
              className="transition-colors hover:text-foreground"
            >
              Courses
            </Link>
            {currentUser ? (
              <Link
                to="/dashboard"
                className="transition-colors hover:text-foreground"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="transition-colors hover:text-foreground"
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="transition-colors hover:text-foreground"
                >
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </div>
      </footer>

      <DevUI
        users={users}
        currentUser={currentUser}
        devCountry={devCountry}
        countryTierInfo={countryTierInfo}
        countries={countries}
      />
      {import.meta.env.DEV && (
        <PrototypeSwitcher
          options={LANDING_VARIANT_OPTIONS}
          names={LANDING_VARIANT_NAMES}
          current={variant}
        />
      )}
    </div>
  );
}

function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn("font-display font-black tracking-tight", className)}
    >
      Cadence<span className="text-spark">.</span>
    </Link>
  );
}

function CourseCard({
  course,
  featured = false,
}: {
  course: FeaturedCourse;
  featured?: boolean;
}) {
  return (
    <Link to={`/courses/${course.slug}`} className="group block">
      <Card
        className={cn(
          "lp-neu-card overflow-hidden pt-0 transition-shadow",
          featured ? "group-hover:shadow-lg" : "h-full group-hover:shadow-md"
        )}
      >
        <div className="relative">
          <CourseImage
            src={course.coverImageUrl}
            alt={course.title}
            className="aspect-video w-full object-cover"
          />
          {featured && (
            <span className="absolute left-4 top-4 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-card-foreground backdrop-blur">
              Featured
            </span>
          )}
        </div>
        <CardHeader>
          {featured && (
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {course.categoryName}
            </p>
          )}
          {featured ? (
            <h2 className="text-2xl font-bold leading-snug tracking-tight group-hover:text-primary">
              {course.title}
            </h2>
          ) : (
            <h3 className="font-semibold leading-snug group-hover:text-primary">
              {course.title}
            </h3>
          )}
        </CardHeader>
        <CardContent>
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {course.description}
          </p>
        </CardContent>
        <CardFooter
          className={cn(
            "flex items-center justify-between text-muted-foreground",
            featured ? "text-sm" : "text-xs"
          )}
        >
          <span className="flex items-center gap-2">
            {featured ? (
              <UserAvatar
                name={course.instructorName}
                avatarUrl={course.instructorAvatarUrl}
                className="size-6"
              />
            ) : (
              <User className="size-3" />
            )}
            {course.instructorName}
          </span>
          <span className="flex items-center gap-1">
            <BookOpen className="size-3" />
            {course.lessonCount} lessons
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
