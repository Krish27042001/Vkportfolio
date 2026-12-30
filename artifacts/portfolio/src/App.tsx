import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { motion, useScroll, useSpring } from "framer-motion";
import { useState, useEffect } from "react";

import Hero                from "@/components/sections/Hero";
import About               from "@/components/sections/About";
import Skills              from "@/components/sections/Skills";
import Experience          from "@/components/sections/Experience";
import Analytics           from "@/components/sections/Analytics";
import Portfolio           from "@/components/sections/Portfolio";
// import Testimonials        from "@/components/sections/Testimonials";
import Contact             from "@/components/sections/Contact";
import Footer              from "@/components/sections/Footer";
import FloatingCTA         from "@/components/sections/FloatingCTA";
import Header              from "@/components/sections/Header";
import FunnelAndCaseStudies from "@/components/sections/Funnelandcasestudies";
import Acheivements         from "./components/sections/Acheivements";

const queryClient = new QueryClient();

function Home() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setPastHero(window.scrollY > window.innerHeight * 1.9);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/30">

      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-primary origin-left z-50"
        style={{ scaleX }}
      />

      <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none fixed" />
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background/90 to-background pointer-events-none fixed" />

      <Header showNav={pastHero} />

      {/* Hero — full viewport */}
      <Hero />

      {/* About — horizontal scroll */}
      <About />

      {/* Rest of page — normal vertical scroll */}
      <div id="skills">      <Skills />      </div>
      <div id="experience">  <Experience />  </div>
      <Analytics />

      {/* Conversion Funnel + Case Studies */}
      <div id="funnel">
        <FunnelAndCaseStudies />
      </div>

      {/* Achievements */}
      <div id="achievements">
        <Acheivements />
      </div>

      <div id="portfolio">   <Portfolio />   </div>
      {/* <Testimonials /> */}
      <div id="contact">     <Contact />     </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 lg:px-12">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      </div>

      <Footer />
      <FloatingCTA />
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}