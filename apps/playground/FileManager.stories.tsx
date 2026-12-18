import { FileManager, type FileManagerProps } from "@folio/react";
import "@folio/react/style.css";
import "./examples.css";
import { initial } from "./sample";
import { Controlled } from "./examplePanels";
import { FeatureLab } from "./FeatureLab";

export default {
  title: "Folio/FileManager",
  component: FileManager,
  parameters: { layout: "fullscreen" },
};
const example = (props: FileManagerProps) => ({
  render: () => <FileManager initialFiles={initial} {...props} />,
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
