import Numbers from "./Numbers.jsx";
import Review from "./Review.jsx";

export default function Check(props) {
  return props.state.mode === "mail" ? <Review {...props} /> : <Numbers {...props} />;
}
