import FeatureUnavailable from "@/components/views/FeatureUnavailable"

// The project sets table (see ./columns.tsx) was not finished: it loaded its
// data from an unconfigured backend URL and failed. Hidden until it is built.
const ProjectSetsPage = () => <FeatureUnavailable title="Project sets" />

export default ProjectSetsPage
