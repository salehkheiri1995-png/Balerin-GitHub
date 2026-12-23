"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="box narrow">
      <h1>بارگذاری صفحه انجام نشد</h1>
      <button onClick={reset}>دوباره تلاش کنید</button> •{" "}
      <a href="/">فروشگاه</a>
    </main>
  );
}
