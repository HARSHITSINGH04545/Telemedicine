import Banner from "../components/Banner";
import Header from "../components/Header";
import SpecialityMenu from "../components/SpecialityMenu";
import TopDoctors from "../components/TopDoctors";

const Home = () => {
  return (
    <div>
{/* //     <div className="p-10 space-y-4 bg-base-100 text-base-content">
//   <button className="btn btn-primary">Primary</button>
//   <button className="btn btn-secondary">Secondary</button>
//   <button className="btn btn-accent">Accent</button>
// </div> */}
      <Header />
      <SpecialityMenu />
      <TopDoctors />
      <Banner />
    </div>
  );
};

export default Home;
