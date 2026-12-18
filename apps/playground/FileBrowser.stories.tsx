import { FileBrowser, type FileBrowserProps } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";
import "./examples.css";
import { initial } from "./sample";
import { Controlled } from "./examplePanels";
import { FeatureLab } from "./FeatureLab";

export default {
  title: "H2 React File Browser/FileBrowser",
  component: FileBrowser,
  parameters: { layout: "fullscreen" },
};
const example = (props: FileBrowserProps) => ({
  render: () => <FileBrowser initialFiles={initial} {...props} />,
});
export const Library = example({});
export const ReadOnly = example({
  readOnly: true,
  features: { tags: false, trash: false },
});
export const KoreanList = example({ locale: "ko", defaultView: "list" });
export const DarkColumns = example({
  defaultView: "columns",
  defaultAppearance: { theme: "dark" },
});
export const HostOwned = {
  render: () => (
    <div className="examples">
      <Controlled language="en" />
    </div>
  ),
};
export const Configuration = {
  render: () => (
    <div className="examples">
      <FeatureLab language="en" />
    </div>
  ),
};
